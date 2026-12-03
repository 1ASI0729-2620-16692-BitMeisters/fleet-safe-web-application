import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { Notifier } from '../../shared/application/notifier';
import { VehicleIncidentSummary } from '../domain/model/vehicle-incident-summary.entity';
import { FleetApi } from '../infrastructure/fleet-api';
import { FleetStore } from './fleet.store';

describe('FleetStore incident history', () => {
  const api = {
    getCompanies: vi.fn(),
    getFleets: vi.fn(),
    getVehicles: vi.fn(),
    getDrivers: vi.fn(),
    getVehicleAssignments: vi.fn(),
    getVehicleIncidents: vi.fn(),
  };

  function createStore(): FleetStore {
    TestBed.configureTestingModule({
      providers: [
        { provide: FleetApi, useValue: api },
        { provide: Notifier, useValue: {} },
      ],
    });
    return TestBed.inject(FleetStore);
  }

  function summary(id: string, reportedAt: string): VehicleIncidentSummary {
    return new VehicleIncidentSummary({
      id,
      vehicleId: 'vehicle-1',
      description: 'The brakes make noise.',
      severity: 'HIGH',
      status: 'REGISTERED',
      reportedAt,
      resolutionType: null,
      resolvedAt: null,
      correctiveActionCount: 0,
      repairCount: 0,
    });
  }

  beforeEach(() => {
    vi.resetAllMocks();
    for (const request of [
      api.getCompanies,
      api.getFleets,
      api.getVehicles,
      api.getDrivers,
      api.getVehicleAssignments,
    ]) {
      request.mockReturnValue(of([]));
    }
  });

  it('keeps the incident history of a vehicle', () => {
    api.getVehicleIncidents.mockReturnValue(
      of([summary('new', '2026-12-01T10:00:00Z'), summary('old', '2026-11-20T10:00:00Z')]),
    );
    const store = createStore();

    store.loadVehicleIncidents('vehicle-1');

    expect(store.vehicleIncidents()['vehicle-1'].map((item) => item.id)).toEqual(['new', 'old']);
    expect(store.incidentsErrors()['vehicle-1']).toBeUndefined();
  });

  it('keeps an empty history for a vehicle without incidents', () => {
    api.getVehicleIncidents.mockReturnValue(of([]));
    const store = createStore();

    store.loadVehicleIncidents('vehicle-1');

    expect(store.vehicleIncidents()['vehicle-1']).toEqual([]);
  });

  it('publishes a message when the history cannot be loaded', () => {
    api.getVehicleIncidents.mockReturnValue(throwError(() => new Error('offline')));
    const store = createStore();

    store.loadVehicleIncidents('vehicle-1');

    expect(store.incidentsErrors()['vehicle-1']).toBe('fleet.errors.incidentsFailed');
  });

  it('ignores the late answer of a previous request', () => {
    const first = new Subject<VehicleIncidentSummary[]>();
    const second = new Subject<VehicleIncidentSummary[]>();
    api.getVehicleIncidents.mockReturnValueOnce(first).mockReturnValueOnce(second);
    const store = createStore();

    store.loadVehicleIncidents('vehicle-1');
    store.loadVehicleIncidents('vehicle-1');
    second.next([summary('latest', '2026-12-01T10:00:00Z')]);
    first.next([summary('stale', '2026-11-01T10:00:00Z')]);

    expect(store.vehicleIncidents()['vehicle-1'].map((item) => item.id)).toEqual(['latest']);
  });

  it('keeps the failure of a vehicle out of the history of another one', () => {
    const late = new Subject<never>();
    api.getVehicleIncidents.mockReturnValueOnce(late).mockReturnValueOnce(of([]));
    const store = createStore();

    store.loadVehicleIncidents('vehicle-a');
    store.loadVehicleIncidents('vehicle-b');
    late.error(new Error('offline'));

    expect(store.incidentsErrors()['vehicle-a']).toBe('fleet.errors.incidentsFailed');
    expect(store.incidentsErrors()['vehicle-b']).toBeUndefined();
  });
});
