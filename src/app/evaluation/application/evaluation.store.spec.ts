import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { EvaluatedVehicle } from '../domain/model/evaluated-vehicle.entity';
import { OperationalAuthorization } from '../domain/model/operational-authorization.entity';
import { OperationalStatus } from '../domain/model/operational-status.enum';
import { EvaluationApi } from '../infrastructure/evaluation-api';
import { EvaluationStore } from './evaluation.store';

const vehicles = [
  new EvaluatedVehicle({ id: 'vehicle-1', plate: 'XYZ-456', brand: 'Scania', model: 'R450' }),
  new EvaluatedVehicle({ id: 'vehicle-2', plate: 'ABC-123', brand: 'Volvo', model: 'FH 460' }),
];

const blocked = new OperationalAuthorization({
  id: 'authorization-1',
  vehicleId: 'vehicle-2',
  status: OperationalStatus.NOT_ENABLED,
  isOverride: false,
  overrideReason: null,
  authorizedAt: new Date('2026-11-07T05:44:00Z'),
});

describe('EvaluationStore', () => {
    const api = {
        getVehicles: vi.fn(),
        getCurrentAuthorizations: vi.fn(),
        liftBlock: vi.fn(),
        reevaluate: vi.fn(),
      };
  const command = { vehicleId: 'vehicle-2', reason: 'Brake light repaired' };
  const lifted = new OperationalAuthorization({
    id: 'authorization-2',
    vehicleId: 'vehicle-2',
    status: OperationalStatus.ENABLED,
    isOverride: true,
    overrideReason: command.reason,
    authorizedAt: new Date('2026-11-08T10:00:00Z'),
  });

  function createStore(): EvaluationStore {
    TestBed.configureTestingModule({ providers: [{ provide: EvaluationApi, useValue: api }] });
    return TestBed.inject(EvaluationStore);
  }

  beforeEach(() => {
    vi.resetAllMocks();
    api.getVehicles.mockReturnValue(of(vehicles));
    api.getCurrentAuthorizations.mockReturnValue(of([blocked]));
  });

  it('counts the vehicles of each status, including the ones never inspected', () => {
    const store = createStore();

    store.load();

    expect(store.counts()[OperationalStatus.NOT_ENABLED]).toBe(1);
    expect(store.counts()[OperationalStatus.NOT_INSPECTED]).toBe(1);
    expect(store.counts()[OperationalStatus.ENABLED]).toBe(0);
  });

  it('lists the vehicles by plate and filters them by status', () => {
    const store = createStore();
    store.load();

    expect(store.filteredConditions().map((condition) => condition.plate)).toEqual(['ABC-123', 'XYZ-456']);

    store.filterByStatus(OperationalStatus.NOT_ENABLED);

    expect(store.filteredConditions().map((condition) => condition.plate)).toEqual(['ABC-123']);
  });

  it('reports an error when the statuses cannot be loaded', () => {
    api.getCurrentAuthorizations.mockReturnValue(throwError(() => new Error('Failed to fetch entities')));
    const store = createStore();

    store.load();

    expect(store.error()).toBe(true);
    expect(store.loading()).toBe(false);
  });

  it('shows the vehicle as enabled once its block is lifted', () => {
    api.liftBlock.mockReturnValue(of(lifted));
    const store = createStore();
    store.load();
    const done = vi.fn();

    store.liftBlock(command, done);

    expect(api.liftBlock).toHaveBeenCalledWith(command);
    expect(store.counts()[OperationalStatus.NOT_ENABLED]).toBe(0);
    expect(store.counts()[OperationalStatus.ENABLED]).toBe(1);
    expect(done).toHaveBeenCalled();
    expect(store.lifting()).toBe(false);
  });

  it('reloads the board when the vehicle is no longer blocked', () => {
    api.liftBlock.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const store = createStore();
    store.load();
    const done = vi.fn();

    store.liftBlock(command, done);

    expect(store.liftError()).toBe('evaluation.liftBlock.errors.outdated');
    expect(api.getCurrentAuthorizations).toHaveBeenCalledTimes(2);
    expect(done).not.toHaveBeenCalled();
  });

  it('keeps the vehicle blocked when the request fails', () => {
    api.liftBlock.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const store = createStore();
    store.load();

    store.liftBlock(command);

    expect(store.liftError()).toBe('evaluation.liftBlock.errors.saveFailed');
    expect(store.counts()[OperationalStatus.NOT_ENABLED]).toBe(1);
  });

  it('sends the request once while it is still being saved', () => {
    api.liftBlock.mockReturnValue(new Subject<OperationalAuthorization>());
    const store = createStore();

    store.liftBlock(command);
    store.liftBlock(command);

    expect(api.liftBlock).toHaveBeenCalledTimes(1);
  });

  describe('reevaluate', () => {
        const reevaluation = { vehicleId: 'vehicle-2', incidentId: 'incident-1' };
        const observed = new OperationalAuthorization({
            id: 'authorization-3',
            vehicleId: 'vehicle-2',
            status: OperationalStatus.OBSERVED,
            isOverride: false,
            overrideReason: null,
            authorizedAt: new Date('2026-12-01T15:10:00Z'),
          });

          it('shows the new status of the vehicle and hands the authorization to the caller', () => {
              api.reevaluate.mockReturnValue(of(observed));
              const store = createStore();
              store.load();
              const done = vi.fn();

                store.reevaluate(reevaluation, done);
                expect(api.reevaluate).toHaveBeenCalledWith(reevaluation);
              expect(store.counts()[OperationalStatus.NOT_ENABLED]).toBe(0);
              expect(store.counts()[OperationalStatus.OBSERVED]).toBe(1);
              expect(done).toHaveBeenCalledWith(observed);
              expect(store.reevaluating()).toBe(false);
          });

          it('shows the message of the backend when it refuses the reevaluation', () => {
              const detail = 'La incidencia sigue abierta, por lo que aún no se puede reevaluar el vehículo.';
              api.reevaluate.mockReturnValue(
                  throwError(() => new HttpErrorResponse({ status: 409, error: { detail } })),
                );
              const store = createStore();
              const done = vi.fn();

                store.reevaluate(reevaluation, done);

                expect(store.reevaluationError()).toBe(detail);
              expect(done).not.toHaveBeenCalled();
              expect(store.reevaluating()).toBe(false);
          });

          it('explains that the role is not allowed when the backend answers 403', () => {
              api.reevaluate.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
              const store = createStore();

                store.reevaluate(reevaluation);

                expect(store.reevaluationError()).toBe('evaluation.reevaluate.errors.notAllowed');
          });

          it('falls back to a generic message when the backend gives no reason', () => {
              api.reevaluate.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
              const store = createStore();

                store.reevaluate(reevaluation);

                expect(store.reevaluationError()).toBe('evaluation.reevaluate.errors.failed');
          });

          it('sends the request once while it is still being saved', () => {
              api.reevaluate.mockReturnValue(new Subject<OperationalAuthorization>());
              const store = createStore();

                store.reevaluate(reevaluation);
              store.reevaluate(reevaluation);

                expect(api.reevaluate).toHaveBeenCalledTimes(1);
            });
      });
});
