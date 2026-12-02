import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { PlanCode } from '../domain/model/plan-code.enum';
import { Plan } from '../domain/model/plan.entity';
import { SubscriptionStatus } from '../domain/model/subscription-status.enum';
import { Subscription } from '../domain/model/subscription.entity';
import { SubscriptionPayment } from '../domain/model/subscription-payment.entity';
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

const payment = new SubscriptionPayment({
  id: 'pi_test_1',
  clientSecret: 'pi_test_1_secret_abc',
  planCode: PlanCode.PREMIUM,
  vehicles: 15,
  amount: 225,
  currency: 'PEN',
});

describe('SubscriptionsStore', () => {
  const api = {
    getPlans: vi.fn(),
    getCurrentSubscription: vi.fn(),
    subscribe: vi.fn(),
    cancelSubscription: vi.fn(),
    createPayment: vi.fn(),
  };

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

  it('starts the payment of a paid plan so it can be confirmed', () => {
    api.createPayment.mockReturnValue(of(payment));
    const store = createStore();
    const done = vi.fn();

    store.startPayment({ planCode: PlanCode.PREMIUM, vehicles: 15 }, done);

    expect(api.createPayment).toHaveBeenCalledWith({ planCode: PlanCode.PREMIUM, vehicles: 15 });
    expect(store.payment()?.clientSecret).toBe('pi_test_1_secret_abc');
    expect(store.saving()).toBe(false);
    expect(done).toHaveBeenCalledWith(null);
  });

  it('keeps the payment already started for the same plan and vehicles', () => {
    api.createPayment.mockReturnValue(of(payment));
    const store = createStore();
    store.startPayment({ planCode: PlanCode.PREMIUM, vehicles: 15 }, vi.fn());
    const done = vi.fn();

    store.startPayment({ planCode: PlanCode.PREMIUM, vehicles: 15 }, done);

    expect(api.createPayment).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(null);
  });

  it('starts a new payment when the vehicles change', () => {
    api.createPayment.mockReturnValue(of(payment));
    const store = createStore();
    store.startPayment({ planCode: PlanCode.PREMIUM, vehicles: 15 }, vi.fn());

    store.startPayment({ planCode: PlanCode.PREMIUM, vehicles: 20 }, vi.fn());

    expect(api.createPayment).toHaveBeenCalledTimes(2);
  });

  it('shows the reason the backend gives when payments are unavailable', () => {
    api.createPayment.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 503, error: { detail: 'Los pagos no están disponibles.' } })),
    );
    const store = createStore();
    const done = vi.fn();

    store.startPayment({ planCode: PlanCode.PREMIUM, vehicles: 15 }, done);

    expect(done).toHaveBeenCalledWith('Los pagos no están disponibles.');
    expect(store.payment()).toBeNull();
    expect(store.saving()).toBe(false);
  });

  it('subscribes with the payment that succeeded and forgets it', () => {
    api.createPayment.mockReturnValue(of(payment));
    api.subscribe.mockReturnValue(of(premium));
    const store = createStore();
    store.startPayment({ planCode: PlanCode.PREMIUM, vehicles: 15 }, vi.fn());
    const done = vi.fn();

    store.subscribe({ planCode: PlanCode.PREMIUM, vehicles: 15, paymentId: 'pi_test_1' }, done);

    expect(api.subscribe).toHaveBeenCalledWith({ planCode: PlanCode.PREMIUM, vehicles: 15, paymentId: 'pi_test_1' });
    expect(store.current()).toBe(premium);
    expect(store.payment()).toBeNull();
    expect(done).toHaveBeenCalledWith(null);
  });

  it('forgets the payment started when the choice is dropped', () => {
    api.createPayment.mockReturnValue(of(payment));
    const store = createStore();
    store.startPayment({ planCode: PlanCode.PREMIUM, vehicles: 15 }, vi.fn());

    store.clearPayment();

    expect(store.payment()).toBeNull();
  });
});
