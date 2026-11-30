import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Notifier } from '../../../../shared/application/notifier';
import { SubscriptionsStore } from '../../../application/subscriptions.store';
import { currencySymbol } from '../../money';

/**
 * Shows the administrator the plan the company is subscribed to, its status and its renewal date,
 * and lets them change the plan or cancel the subscription.
 */
@Component({
  selector: 'app-current-subscription',
  imports: [DatePipe, DecimalPipe, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe],
  templateUrl: './current-subscription.html',
  styleUrl: './current-subscription.css',
})
export class CurrentSubscription implements OnInit {
  protected readonly store = inject(SubscriptionsStore);
  private readonly notifier = inject(Notifier);
  protected readonly currencySymbol = currencySymbol;
  protected readonly confirmingCancel = signal(false);

  ngOnInit(): void {
    this.store.load();
  }

  cancelSubscription = (): void =>
    this.store.cancel((error) => {
      this.confirmingCancel.set(false);
      if (error) this.notifier.error(error);
      else this.notifier.success('subscriptions.notifications.cancelled');
    });
}
