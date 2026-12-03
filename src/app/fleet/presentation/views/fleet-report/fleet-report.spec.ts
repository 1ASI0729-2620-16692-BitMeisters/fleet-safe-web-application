import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { FleetStore } from '../../../application/fleet.store';
import { Fleet } from '../../../domain/model/fleet.entity';
import { VehicleStatus } from '../../../domain/model/vehicle-status.enum';
import { VehicleType } from '../../../domain/model/vehicle-type.enum';
import { Vehicle } from '../../../domain/model/vehicle.entity';
import { FleetReportView } from './fleet-report';

const vehicle = (id: string, plate: string, fleetId: string, currentStatus: VehicleStatus) =>
  new Vehicle({
    id,
    fleetId,
    plate,
    brand: 'Volvo',
    model: 'FH',
    year: 2024,
    type: VehicleType.LARGE,
    capacity: 20,
    currentStatus,
  });

const fleets = [
  new Fleet({ id: 'fleet-1', companyId: 'c1', name: 'Flota Lima', description: '' }),
  new Fleet({ id: 'fleet-2', companyId: 'c1', name: 'Flota Cusco', description: '' }),
];

function render(options: { documentsError?: string } = {}) {
  const store = {
    vehicles: signal([
      vehicle('v1', 'ABC-123', 'fleet-1', VehicleStatus.NOT_ENABLED),
      vehicle('v2', 'XYZ-456', 'fleet-2', VehicleStatus.NOT_ENABLED),
      vehicle('v3', 'DEF-789', 'fleet-2', VehicleStatus.ENABLED),
    ]),
    fleets: signal(fleets),
    fleetsById: signal(new Map(fleets.map((fleet) => [fleet.id, fleet] as const))),
    expiringDocuments: signal([
      {
        id: 'd1',
        vehicleId: 'v1',
        documentTypeId: 't1',
        number: 'SOAT-1',
        expirationDate: '2026-12-10',
      },
    ]),
    documentTypeNames: signal(new Map([['t1', 'SOAT']])),
    loaded: signal(true),
    error: signal<string | null>(null),
    reportDocumentsLoading: signal(false),
    reportDocumentsError: signal<string | null>(options.documentsError ?? null),
    load: vi.fn(),
    loadReportDocuments: vi.fn(),
  };
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
  TestBed.configureTestingModule({
    imports: [FleetReportView],
    providers: [
      provideRouter([]),
      provideTranslateService(),
      { provide: FleetStore, useValue: store },
    ],
  });
  const fixture = TestBed.createComponent(FleetReportView);
  fixture.detectChanges();
  const element = fixture.nativeElement as HTMLElement;
  return { fixture, store, element, print };
}

describe('FleetReportView', () => {
  it('loads the documents about to expire when it opens', () => {
    const { store } = render();

    expect(store.loadReportDocuments).toHaveBeenCalledTimes(1);
  });

  it('shows the vehicles that are not enabled and the documents about to expire', () => {
    const { element } = render();
    const text = element.textContent ?? '';

    expect(text).toContain('ABC-123');
    expect(text).toContain('XYZ-456');
    expect(text).not.toContain('DEF-789');
    expect(text).toContain('SOAT-1');
  });

  it('limits the report to the fleet chosen in the filter', () => {
    const { fixture, element } = render();

    fixture.componentInstance['fleetFilter'].set('fleet-2');
    fixture.detectChanges();
    const text = element.textContent ?? '';

    expect(text).toContain('XYZ-456');
    expect(text).not.toContain('ABC-123');
    expect(text).not.toContain('SOAT-1');
  });

  it('says so when the documents could not be loaded, and still shows the vehicles', () => {
    const { element } = render({ documentsError: 'fleet.report.errors.documentsFailed' });
    const text = element.textContent ?? '';

    expect(text).toContain('fleet.report.errors.documentsFailed');
    expect(text).toContain('ABC-123');
  });

  it('opens the print dialog', () => {
    const { fixture, print } = render();

    fixture.componentInstance['print']();

    expect(print).toHaveBeenCalledTimes(1);
  });
});
