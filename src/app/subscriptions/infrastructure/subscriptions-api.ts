import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApi } from '../../shared/infrastructure/base-api';
import { CreateSubscriptionPaymentCommand } from '../domain/model/create-subscription-payment.command';
import { Plan } from '../domain/model/plan.entity';
import { SubscribeCommand } from '../domain/model/subscribe.command';
import { Subscription } from '../domain/model/subscription.entity';
import { SubscriptionPayment } from '../domain/model/subscription-payment.entity';
import { PlanAssembler } from './plan-assembler';
import { PlansApiEndpoint } from './plans-api-endpoint';
import { SubscriptionAssembler } from './subscription-assembler';
import { SubscriptionPaymentAssembler } from './subscription-payment-assembler';
import { SubscriptionPaymentsApiEndpoint } from './subscription-payments-api-endpoint';
import { SubscriptionsApiEndpoint } from './subscriptions-api-endpoint';

/**
 * Infrastructure facade that exposes the plans, subscription and payment operations.
 */
@Injectable({ providedIn: 'root' })
export class SubscriptionsApi extends BaseApi {
  private readonly http = inject(HttpClient);
  private readonly plansEndpoint = new PlansApiEndpoint(this.http, new PlanAssembler());
  private readonly subscriptionsEndpoint = new SubscriptionsApiEndpoint(this.http, new SubscriptionAssembler());
  private readonly paymentsEndpoint = new SubscriptionPaymentsApiEndpoint(this.http, new SubscriptionPaymentAssembler());

  getPlans = (): Observable<Plan[]> => this.plansEndpoint.getAll();

  getCurrentSubscription = (): Observable<Subscription | null> => this.subscriptionsEndpoint.getCurrent();

  subscribe = (command: SubscribeCommand): Observable<Subscription> => this.subscriptionsEndpoint.subscribe(command);

  cancelSubscription = (id: string): Observable<Subscription> => this.subscriptionsEndpoint.cancel(id);

  createPayment = (command: CreateSubscriptionPaymentCommand): Observable<SubscriptionPayment> =>
    this.paymentsEndpoint.create(command);
}
