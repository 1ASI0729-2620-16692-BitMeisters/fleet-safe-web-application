import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { Notifier } from '../../shared/application/notifier';
import { FleetApi } from '../infrastructure/fleet-api';
import { FleetStore } from './fleet.store';

describe('FleetStore refresh', () => {
  const api = {
    getCompanies: vi.fn(),
    getFleets: vi.fn(),
    getVehicles: vi.fn(),
    getDrivers: vi.fn(),
    getVehicleAssignments: vi.fn(),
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

  beforeEach(() => {
    vi.resetAllMocks();
    for (const request of Object.values(api)) request.mockReturnValue(of([]));
  });

  it('loads the data again once the previous load has finished', () => {
    const store = createStore();

    store.refresh();

    expect(api.getVehicles).toHaveBeenCalledTimes(2);
  });

  it('does not request the data twice while it is on its way', () => {
    api.getVehicles.mockReturnValue(new Subject());
    const store = createStore();

    store.refresh();

    expect(api.getVehicles).toHaveBeenCalledTimes(1);
  });
});
