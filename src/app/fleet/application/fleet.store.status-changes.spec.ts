import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { Notifier } from '../../shared/application/notifier';
import { StatusChangeOrigin } from '../domain/model/status-change-origin.enum';
import { VehicleStatusChange } from '../domain/model/vehicle-status-change.entity';
import { VehicleStatus } from '../domain/model/vehicle-status.enum';
import { FleetApi } from '../infrastructure/fleet-api';
import { FleetStore } from './fleet.store';

describe('FleetStore status history', () => {
  const api = {
    getCompanies: vi.fn(),
    getFleets: vi.fn(),
    getVehicles: vi.fn(),
    getDrivers: vi.fn(),
    getVehicleAssignments: vi.fn(),
    getVehicleStatusChanges: vi.fn(),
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

  function change(id: string, origin: StatusChangeOrigin): VehicleStatusChange {
    return new VehicleStatusChange({
      id,
      inspectionId: 'inspection-1',
      origin,
      previousStatus: null,
      status: VehicleStatus.ENABLED,
      reason: null,
      changedAt: '2026-12-01T10:00:00Z',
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

  it('keeps the status history of a vehicle', () => {
    api.getVehicleStatusChanges.mockReturnValue(
      of([
        change('lift', StatusChangeOrigin.BLOCK_LIFT),
        change('first', StatusChangeOrigin.INSPECTION),
      ]),
    );
    const store = createStore();

    store.loadVehicleStatusChanges('vehicle-1');

    expect(store.vehicleStatusChanges()['vehicle-1'].map((item) => item.id)).toEqual([
      'lift',
      'first',
    ]);
    expect(store.statusChangesErrors()['vehicle-1']).toBeUndefined();
  });

  it('publishes a message when the history cannot be loaded', () => {
    api.getVehicleStatusChanges.mockReturnValue(throwError(() => new Error('offline')));
    const store = createStore();

    store.loadVehicleStatusChanges('vehicle-1');

    expect(store.statusChangesErrors()['vehicle-1']).toBe('fleet.errors.statusChangesFailed');
  });

  it('ignores the late answer of a previous request', () => {
    const first = new Subject<VehicleStatusChange[]>();
    const second = new Subject<VehicleStatusChange[]>();
    api.getVehicleStatusChanges.mockReturnValueOnce(first).mockReturnValueOnce(second);
    const store = createStore();

    store.loadVehicleStatusChanges('vehicle-1');
    store.loadVehicleStatusChanges('vehicle-1');
    second.next([change('latest', StatusChangeOrigin.REEVALUATION)]);
    first.next([change('stale', StatusChangeOrigin.INSPECTION)]);

    expect(store.vehicleStatusChanges()['vehicle-1'].map((item) => item.id)).toEqual(['latest']);
  });

  it('keeps the failure of a vehicle out of the history of another one', () => {
    const late = new Subject<never>();
    api.getVehicleStatusChanges.mockReturnValueOnce(late).mockReturnValueOnce(of([]));
    const store = createStore();

    store.loadVehicleStatusChanges('vehicle-a');
    store.loadVehicleStatusChanges('vehicle-b');
    late.error(new Error('offline'));

    expect(store.statusChangesErrors()['vehicle-a']).toBe('fleet.errors.statusChangesFailed');
    expect(store.statusChangesErrors()['vehicle-b']).toBeUndefined();
  });
});
