import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { InspectionResultEntry } from '../../../../inspection/domain/model/inspection-result-entry.entity';
import { ResultValue } from '../../../../inspection/domain/model/result-value.enum';
import { FleetStore } from '../../../application/fleet.store';
import { VehicleStatus } from '../../../domain/model/vehicle-status.enum';
import { VehicleStatusBadge } from '../../components/vehicle-status-badge/vehicle-status-badge';

/** Order in which the results are listed: the ones that need attention come first. */
const RESULT_ORDER: Record<ResultValue, number> = {
  [ResultValue.FAIL]: 0,
  [ResultValue.OBSERVED]: 1,
  [ResultValue.OK]: 2,
};

/**
 * Shows a past inspection of a vehicle without allowing any change (US35): when it was done,
 * who did it, what was found and the evaluation that followed.
 */
@Component({
  selector: 'app-vehicle-inspection-detail',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    TranslatePipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    VehicleStatusBadge,
  ],
  templateUrl: './vehicle-inspection-detail.html',
  styleUrl: './vehicle-inspection-detail.css',
})
export class VehicleInspectionDetail {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(FleetStore);

  protected readonly vehicleId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id') ?? '')),
    { initialValue: this.route.snapshot.paramMap.get('id') ?? '' },
  );

  protected readonly inspectionId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('inspectionId') ?? '')),
    { initialValue: this.route.snapshot.paramMap.get('inspectionId') ?? '' },
  );

  protected readonly vehicle = computed(() => this.store.vehiclesById().get(this.vehicleId()));

  protected readonly inspection = computed(() => {
    const inspection = this.store.inspectionDetail();
    return inspection?.id === this.inspectionId() ? inspection : null;
  });

  /** Whether the loaded inspection was done on another vehicle than the one in the route. */
  protected readonly ofAnotherVehicle = computed(() => {
    const inspection = this.inspection();
    return inspection !== null && inspection.vehicleId !== this.vehicleId();
  });

  protected readonly driver = computed(() => {
    const inspection = this.inspection();
    return inspection ? this.store.driversById().get(inspection.driverId) : undefined;
  });

  protected readonly evaluation = computed(
    (): VehicleStatus | undefined => this.store.inspectionEvaluations()[this.inspectionId()],
  );

  protected readonly results = computed(() =>
    [...(this.inspection()?.results ?? [])].sort(
      (a, b) => RESULT_ORDER[a.result] - RESULT_ORDER[b.result],
    ),
  );

  protected readonly okCount = computed(() => this.countOf(ResultValue.OK));
  protected readonly observedCount = computed(() => this.countOf(ResultValue.OBSERVED));
  protected readonly failedCount = computed(() => this.countOf(ResultValue.FAIL));

  constructor() {
    effect(() => {
      const inspectionId = this.inspectionId();
      const vehicleId = this.vehicleId();
      untracked(() => {
        if (inspectionId) this.store.loadInspectionDetail(inspectionId);
        if (vehicleId) this.store.loadVehicleEvaluations(vehicleId);
      });
    });
  }

  /** Loads the inspection again after a failure. */
  protected retry(): void {
    this.store.loadInspectionDetail(this.inspectionId());
  }

  /**
   * Gives the observations written for a result, as one text per observation.
   * @param entry - Result of the inspection.
   */
  protected notesOf(entry: InspectionResultEntry): string[] {
    return entry.observations.map((observation) => observation.description);
  }

  private countOf(value: ResultValue): number {
    return (this.inspection()?.results ?? []).filter((entry) => entry.result === value).length;
  }
}
