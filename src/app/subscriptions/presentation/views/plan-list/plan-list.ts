import { DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, linkedSignal, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { environment } from '../../../../../environments/environment';
import { Notifier } from '../../../../shared/application/notifier';
import { SubscriptionsStore } from '../../../application/subscriptions.store';
import { Plan } from '../../../domain/model/plan.entity';
import { currencySymbol } from '../../money';

/**
 * Lets the administrator compare the plans for the number of vehicles of the company and subscribe it to one.
 * The Enterprise plan is agreed with sales, so it links to the contact page of the landing page.
 */
@Component({
  selector: 'app-plan-list',
  imports: [
    DecimalPipe,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    TranslatePipe,
  ],
  templateUrl: './plan-list.html',
  styleUrl: './plan-list.css',
})
export class PlanList implements OnInit {
  protected readonly store = inject(SubscriptionsStore);
  private readonly notifier = inject(Notifier);
  private readonly router = inject(Router);
  protected readonly currencySymbol = currencySymbol;
  protected readonly contactSalesUrl = `${environment.landingPageUrl}/contact.html`;

  /**
   * Vehicles to cover, starting from those of the current subscription.
   */
  protected readonly vehicles = linkedSignal(() => this.store.current()?.vehicles ?? 1);

  protected readonly selected = signal<Plan | null>(null);

  protected readonly selectedTotal = computed(() => this.selected()?.monthlyTotalFor(this.vehicles()) ?? null);

  ngOnInit(): void {
    this.store.load();
  }

  changeVehicles = (value: string): void => {
    const vehicles = Math.floor(Number(value));
    this.vehicles.set(Number.isFinite(vehicles) && vehicles >= 1 ? vehicles : 1);
    this.selected.set(null);
  };

  isCurrent = (plan: Plan): boolean => this.store.current()?.matches(plan.code, this.vehicles()) ?? false;

  isCurrentPlan = (plan: Plan): boolean => this.store.current()?.planCode === plan.code;

  canChoose = (plan: Plan): boolean => plan.selfService && plan.covers(this.vehicles()) && !this.isCurrent(plan);

  choose = (plan: Plan): void => this.selected.set(plan);

  confirm = (): void => {
    const plan = this.selected();
    if (!plan) return;
    this.store.subscribe({ planCode: plan.code, vehicles: this.vehicles() }, (error) => {
      if (error) {
        this.notifier.error(error);
        return;
      }
      this.selected.set(null);
      this.notifier.success('subscriptions.notifications.subscribed');
      this.router.navigate(['/subscriptions']).then();
    });
  };
}
