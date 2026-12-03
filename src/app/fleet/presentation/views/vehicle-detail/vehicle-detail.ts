import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';

import { FleetStore } from '../../../application/fleet.store';
import {
  hasInspectionPeriod,
  InspectionPeriod,
  isInspectionPeriodValid,
  NO_INSPECTION_PERIOD,
} from '../../../domain/model/inspection-period';
import { VehicleStatus } from '../../../domain/model/vehicle-status.enum';
import { VehicleStatusBadge } from '../../components/vehicle-status-badge/vehicle-status-badge';

/**
 * Shows everything Fleet Management knows about a vehicle (US14): its data, its condition, who
 * drives it, who drove it before and the inspections performed on it.
 */
@Component({
  selector: 'app-vehicle-detail',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    TranslatePipe,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTableModule,
    VehicleStatusBadge,
  ],
  templateUrl: './vehicle-detail.html',
  styleUrl: './vehicle-detail.css',
})
export class VehicleDetail {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(FleetStore);

  protected readonly vehicleId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id') ?? '')),
    { initialValue: this.route.snapshot.paramMap.get('id') ?? '' },
  );

  protected readonly vehicle = computed(() => this.store.vehiclesById().get(this.vehicleId()));

  protected readonly fleet = computed(() => {
    const vehicle = this.vehicle();
    return vehicle ? this.store.fleetsById().get(vehicle.fleetId) : undefined;
  });

  protected readonly company = computed(() => {
    const fleet = this.fleet();
    return fleet ? this.store.companiesById().get(fleet.companyId) : undefined;
  });

  protected readonly activeAssignment = computed(
    () => this.vehicle()?.getActiveAssignment(this.store.vehicleAssignments()) ?? null,
  );

  protected readonly activeDriver = computed(() => {
    const assignment = this.activeAssignment();
    return assignment ? this.store.driversById().get(assignment.driverId) : undefined;
  });

  protected readonly assignmentHistory = computed(() =>
    this.store
      .vehicleAssignments()
      .filter((assignment) => assignment.vehicleId === this.vehicleId())
      .sort((a, b) => b.assignedFrom.localeCompare(a.assignedFrom)),
  );

  protected readonly inspections = computed(
    () => this.store.vehicleInspections()[this.vehicleId()] ?? [],
  );

  protected readonly inspectionsRequested = computed(
    () => this.vehicleId() in this.store.vehicleInspections(),
  );

  protected readonly statusChangesError = computed(
    () => this.store.statusChangesErrors()[this.vehicleId()] ?? null,
  );

  protected readonly incidentsError = computed(
    () => this.store.incidentsErrors()[this.vehicleId()] ?? null,
  );

  protected readonly statusChanges = computed(
    () => this.store.vehicleStatusChanges()[this.vehicleId()] ?? [],
  );

  protected readonly statusChangesRequested = computed(
    () => this.vehicleId() in this.store.vehicleStatusChanges(),
  );

  protected readonly incidents = computed(
    () => this.store.vehicleIncidents()[this.vehicleId()] ?? [],
  );

  protected readonly incidentsRequested = computed(
    () => this.vehicleId() in this.store.vehicleIncidents(),
  );

  protected readonly periodFrom = signal('');
  protected readonly periodTo = signal('');
  private readonly appliedPeriod = signal<InspectionPeriod>(NO_INSPECTION_PERIOD);

  protected readonly periodValid = computed(() =>
    isInspectionPeriodValid({ from: this.periodFrom(), to: this.periodTo() }),
  );

  protected readonly periodApplied = computed(() => hasInspectionPeriod(this.appliedPeriod()));

  protected readonly canClearPeriod = computed(
    () => this.periodApplied() || this.periodFrom() !== '' || this.periodTo() !== '',
  );

  protected readonly assignmentColumns = ['driver', 'assignedFrom', 'assignedTo', 'state'];
  protected readonly inspectionColumns = [
    'startedAt',
    'status',
    'odometer',
    'driver',
    'okCount',
    'observedCount',
    'failedCount',
    'evaluation',
    'open',
  ];
  protected readonly incidentColumns = [
    'reportedAt',
    'description',
    'severity',
    'status',
    'actions',
    'resolution',
    'open',
  ];

  constructor() {
    effect(() => {
      const id = this.vehicleId();
      if (id) {
        untracked(() => {
          this.resetPeriod();
          this.loadInspections(id);
          this.store.loadVehicleEvaluations(id);
          this.store.loadVehicleIncidents(id);
          this.store.loadVehicleStatusChanges(id);
        });
      }
    });
  }

  /**
   * Loads the inspections of the vehicle that started within the period in force.
   * @param vehicleId - Identifier of the vehicle.
   */
  protected loadInspections(vehicleId: string): void {
    this.store.loadVehicleInspections(vehicleId, this.appliedPeriod());
  }

  /**
   * Narrows the inspection history to the days chosen in the filter.
   * @param event - Submission of the filter.
   */
  protected applyPeriod(event: Event): void {
    event.preventDefault();
    if (!this.periodValid()) return;
    this.appliedPeriod.set({ from: this.periodFrom(), to: this.periodTo() });
    this.loadInspections(this.vehicleId());
  }

  /** Removes the filter and shows every inspection of the vehicle again. */
  protected clearPeriod(): void {
    this.resetPeriod();
    this.loadInspections(this.vehicleId());
  }

  /**
   * Reads the day typed in a date field.
   * @param event - Input event of the field.
   */
  protected dayOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  /**
   * Gives the license number of a driver, or an empty text when the driver is not known.
   * @param driverId - Identifier of the driver.
   */
  protected driverLicense(driverId: string): string {
    return this.store.driversById().get(driverId)?.licenseNumber ?? '';
  }

  /**
   * Gives the status that the evaluation gave to the vehicle for an inspection, if it was evaluated.
   * @param inspectionId - Identifier of the inspection.
   */
  protected evaluationOf(inspectionId: string): VehicleStatus | undefined {
    return this.store.inspectionEvaluations()[inspectionId];
  }

  /**
   * Answers whether an assignment is in force today.
   * @param assignmentId - Identifier of the assignment.
   */
  protected isCurrent(assignmentId: string): boolean {
    return this.activeAssignment()?.id === assignmentId;
  }

  private resetPeriod(): void {
    this.periodFrom.set('');
    this.periodTo.set('');
    this.appliedPeriod.set(NO_INSPECTION_PERIOD);
  }
}
