import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { PlanCode } from '../domain/model/plan-code.enum';
import { Plan } from '../domain/model/plan.entity';
import { SubscribeCommand } from '../domain/model/subscribe.command';
import { Subscription } from '../domain/model/subscription.entity';
import { SubscriptionsApi } from '../infrastructure/subscriptions-api';

/**
 * Holds the plans of the catalog and the subscription of the company, and orchestrates
 * subscribing to a plan and cancelling the subscription.
 */
@Injectable({ providedIn: 'root' })
export class SubscriptionsStore {
  private readonly subscriptionsApi = inject(SubscriptionsApi);

  private readonly plansSignal = signal<Plan[]>([]);
  readonly plans = this.plansSignal.asReadonly();

  private readonly currentSignal = signal<Subscription | null>(null);
  readonly current = this.currentSignal.asReadonly();

  readonly currentPlan = computed(() => {
    const current = this.currentSignal();
    return current ? (this.plansSignal().find((plan) => plan.code === current.planCode) ?? null) : null;
  });

  private readonly loadingSignal = signal<boolean>(false);
  readonly loading = this.loadingSignal.asReadonly();

  private readonly errorSignal = signal<string | null>(null);
  readonly error = this.errorSignal.asReadonly();

  private readonly savingSignal = signal<boolean>(false);
  readonly saving = this.savingSignal.asReadonly();

  load = (): void => {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    forkJoin({
      plans: this.subscriptionsApi.getPlans(),
      current: this.subscriptionsApi.getCurrentSubscription(),
    }).subscribe({
      next: ({ plans, current }) => {
        this.plansSignal.set(plans);
        this.currentSignal.set(current);
        this.loadingSignal.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorSignal.set(this.errorKeyFor(error));
        this.loadingSignal.set(false);
      },
    });
  };

  planOf = (code: PlanCode): Plan | null => this.plansSignal().find((plan) => plan.code === code) ?? null;

  /**
   * Subscribes the company and reports the error to show, or null when it succeeded.
   */
  subscribe = (command: SubscribeCommand, done: (error: string | null) => void): void => {
    if (this.savingSignal()) return;
    this.savingSignal.set(true);
    this.subscriptionsApi.subscribe(command).subscribe({
      next: (subscription) => {
        this.currentSignal.set(subscription);
        this.savingSignal.set(false);
        done(null);
      },
      error: (error: HttpErrorResponse) => {
        this.savingSignal.set(false);
        done(this.saveErrorFor(error));
      },
    });
  };

  /**
   * Cancels the current subscription and reports the error to show, or null when it succeeded.
   */
  cancel = (done: (error: string | null) => void): void => {
    const current = this.currentSignal();
    if (!current || this.savingSignal()) return;
    this.savingSignal.set(true);
    this.subscriptionsApi.cancelSubscription(current.id).subscribe({
      next: () => {
        this.currentSignal.set(null);
        this.savingSignal.set(false);
        done(null);
      },
      error: (error: HttpErrorResponse) => {
        this.savingSignal.set(false);
        done(this.saveErrorFor(error));
      },
    });
  };

  private errorKeyFor(error: HttpErrorResponse): string {
    if (error.status === 0) return 'errors.network';
    if (error.status === 401) return 'errors.unauthorized';
    if (error.status === 403) return 'errors.forbidden';
    return 'errors.server';
  }

  /**
   * The backend explains conflicts and rejected plans in the language of the request, so its detail is shown.
   */
  private saveErrorFor(error: HttpErrorResponse): string {
    if ([400, 404, 409, 422].includes(error.status) && typeof error.error?.detail === 'string') {
      return error.error.detail;
    }
    return this.errorKeyFor(error);
  }
}
