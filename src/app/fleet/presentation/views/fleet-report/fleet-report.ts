import { DOCUMENT, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

import { FleetStore } from '../../../application/fleet.store';
import { FleetReport } from '../../../domain/model/fleet-report';
import { localDate } from '../../../domain/model/local-date';
import { VehicleStatus } from '../../../domain/model/vehicle-status.enum';
import { Vehicle } from '../../../domain/model/vehicle.entity';
import { fleetReportRows, toCsv } from './fleet-report-csv';

/** Value of the filter that reports on every fleet. */
const ALL_FLEETS = 'ALL';

/**
 * Report of the condition of the fleet (US36): the vehicles by status, the ones that are not
 * enabled and the documents about to expire. It can be limited to one fleet, printed or
 * downloaded.
 */
@Component({
  selector: 'app-fleet-report',
  imports: [
    DatePipe,
    RouterLink,
    TranslatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
  ],
  templateUrl: './fleet-report.html',
  styleUrl: './fleet-report.css',
})
export class FleetReportView implements OnInit {
  protected readonly store = inject(FleetStore);
  private readonly translate = inject(TranslateService);
  private readonly document = inject(DOCUMENT);

  protected readonly allFleets = ALL_FLEETS;
  protected readonly statuses = Object.values(VehicleStatus);
  protected readonly vehicleColumns = ['plate', 'vehicle', 'fleet'];
  protected readonly documentColumns = ['plate', 'type', 'number', 'expiresOn', 'daysLeft'];

  protected readonly fleetFilter = signal<string>(ALL_FLEETS);
  protected readonly generatedOn = new Date();

  protected readonly report = computed(() =>
    FleetReport.of({
      fleetId: this.fleetFilter() === ALL_FLEETS ? null : this.fleetFilter(),
      vehicles: this.store.vehicles(),
      documents: this.store.expiringDocuments(),
      documentTypeNames: this.store.documentTypeNames(),
    }),
  );

  ngOnInit(): void {
    this.store.loadReportDocuments();
  }

  protected fleetNameOf(vehicle: Vehicle): string {
    return this.store.fleetsById().get(vehicle.fleetId)?.name ?? '';
  }

  /** Opens the print dialog of the browser. The menus of the application are left out. */
  protected print(): void {
    this.document.defaultView?.print();
  }

  /** Downloads the report as a CSV file, with the fleet and the filter that are shown. */
  protected download(): void {
    const view = this.document.defaultView;
    if (!view) return;

    const fleetName =
      this.fleetFilter() === ALL_FLEETS
        ? this.translate.instant('fleet.report.allFleets')
        : (this.store.fleetsById().get(this.fleetFilter())?.name ?? '');
    const csv = toCsv(
      fleetReportRows({
        report: this.report(),
        fleetName,
        generatedOn: localDate(this.generatedOn),
        translate: (key, params) => this.translate.instant(key, params),
        fleetNameOf: (vehicle) => this.fleetNameOf(vehicle),
      }),
    );

    const url = view.URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = this.document.createElement('a');
    link.href = url;
    link.download = `fleet-report-${localDate(this.generatedOn)}.csv`;
    link.click();
    view.URL.revokeObjectURL(url);
  }
}
