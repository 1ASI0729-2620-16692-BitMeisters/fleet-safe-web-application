import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApi } from '../../shared/infrastructure/base-api';
import { Plan } from '../domain/model/plan.entity';
import { SubscribeCommand } from '../domain/model/subscribe.command';
import { Subscription } from '../domain/model/subscription.entity';
import { PlanAssembler } from './plan-assembler';
import { PlansApiEndpoint } from './plans-api-endpoint';
import { SubscriptionAssembler } from './subscription-assembler';
import { SubscriptionsApiEndpoint } from './subscriptions-api-endpoint';

/**
 * Infrastructure facade that exposes the plans and subscription operations.
 */
@Injectable({ providedIn: 'root' })
export class SubscriptionsApi extends BaseApi {
  private readonly http = inject(HttpClient);
  private readonly plansEndpoint = new PlansApiEndpoint(this.http, new PlanAssembler());
  private readonly subscriptionsEndpoint = new SubscriptionsApiEndpoint(this.http, new SubscriptionAssembler());

  getPlans = (): Observable<Plan[]> => this.plansEndpoint.getAll();

  getCurrentSubscription = (): Observable<Subscription | null> => this.subscriptionsEndpoint.getCurrent();

  subscribe = (command: SubscribeCommand): Observable<Subscription> => this.subscriptionsEndpoint.subscribe(command);

  cancelSubscription = (id: string): Observable<Subscription> => this.subscriptionsEndpoint.cancel(id);
}
