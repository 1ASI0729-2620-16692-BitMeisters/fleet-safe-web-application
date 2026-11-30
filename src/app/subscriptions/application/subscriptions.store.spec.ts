import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { PlanCode } from '../domain/model/plan-code.enum';
import { Plan } from '../domain/model/plan.entity';
import { SubscriptionStatus } from '../domain/model/subscription-status.enum';
import { Subscription } from '../domain/model/subscription.entity';
import { SubscriptionsApi } from '../infrastructure/subscriptions-api';
import { SubscriptionsStore } from './subscriptions.store';

const plans = [
  new Plan({ code: PlanCode.FREE, monthlyPricePerVehicle: 0, currency: 'PEN', maxVehicles: 5, selfService: true, features: [] }),
  new Plan({ code: PlanCode.PREMIUM, monthlyPricePerVehicle: 15, currency: 'PEN', maxVehicles: 50, selfService: true, features: [] }),
  new Plan({ code: PlanCode.ENTERPRISE, monthlyPricePerVehicle: null, currency: 'PEN', maxVehicles: null, selfService: false, features: [] }),
];

const premium = new Subscription({
  id: 'subscription-1',
  planCode: PlanCode.PREMIUM,
  vehicles: 15,
  monthlyTotal: 225,
  currency: 'PEN',
  status: SubscriptionStatus.ACTIVE,
  startedAt: new Date('2026-12-01T15:30:00Z'),
  renewsAt: new Date('2027-01-01T15:30:00Z'),
  cancelledAt: null,
});

describe('SubscriptionsStore', () => {
  const api = { getPlans: vi.fn(), getCurrentSubscription: vi.fn(), subscribe: vi.fn(), cancelSubscription: vi.fn() };

  function createStore(): SubscriptionsStore {
    TestBed.configureTestingModule({ providers: [{ provide: SubscriptionsApi, useValue: api }] });
    return TestBed.inject(SubscriptionsStore);
  }

  beforeEach(() => vi.clearAllMocks());

  it('loads the plans and the current subscription of the company', () => {
    api.getPlans.mockReturnValue(of(plans));
    api.getCurrentSubscription.mockReturnValue(of(premium));
    const store = createStore();

    store.load();

    expect(store.plans()).toHaveLength(3);
    expect(store.current()?.planCode).toBe(PlanCode.PREMIUM);
    expect(store.currentPlan()?.monthlyPricePerVehicle).toBe(15);
    expect(store.loading()).toBe(false);
  });

  it('keeps no subscription when the company has none', () => {
    api.getPlans.mockReturnValue(of(plans));
    api.getCurrentSubscription.mockReturnValue(of(null));
    const store = createStore();

    store.load();

    expect(store.current()).toBeNull();
    expect(store.currentPlan()).toBeNull();
  });

  it('reports a network failure while loading', () => {
    api.getPlans.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    api.getCurrentSubscription.mockReturnValue(of(null));
    const store = createStore();

    store.load();

    expect(store.error()).toBe('errors.network');
  });

  it('becomes the current subscription after subscribing', () => {
    api.subscribe.mockReturnValue(of(premium));
    const store = createStore();
    const done = vi.fn();

    store.subscribe({ planCode: PlanCode.PREMIUM, vehicles: 15 }, done);

    expect(api.subscribe).toHaveBeenCalledWith({ planCode: PlanCode.PREMIUM, vehicles: 15 });
    expect(store.current()).toBe(premium);
    expect(done).toHaveBeenCalledWith(null);
  });

  it('shows the reason the backend gives for rejecting a subscription', () => {
    api.subscribe.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 422, error: { detail: 'El plan no cubre tantos vehículos.' } })),
    );
    const store = createStore();
    const done = vi.fn();

    store.subscribe({ planCode: PlanCode.FREE, vehicles: 8 }, done);

    expect(done).toHaveBeenCalledWith('El plan no cubre tantos vehículos.');
    expect(store.saving()).toBe(false);
  });

  it('leaves the company without subscription after cancelling it', () => {
    api.getPlans.mockReturnValue(of(plans));
    api.getCurrentSubscription.mockReturnValue(of(premium));
    api.cancelSubscription.mockReturnValue(of(premium));
    const store = createStore();
    store.load();
    const done = vi.fn();

    store.cancel(done);

    expect(api.cancelSubscription).toHaveBeenCalledWith('subscription-1');
    expect(store.current()).toBeNull();
    expect(done).toHaveBeenCalledWith(null);
  });
});
