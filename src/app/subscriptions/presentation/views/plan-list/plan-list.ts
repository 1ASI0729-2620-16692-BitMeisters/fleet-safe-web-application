import { DecimalPipe } from '@angular/common';
import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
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
import { StripePaymentGateway } from '../../../infrastructure/stripe-payment-gateway';
import { currencySymbol } from '../../money';

/**
 * Lets the administrator compare the plans for the number of vehicles of the company and subscribe it to one.
 * The Enterprise plan is agreed with sales, so it links to the contact page of the landing page.
 * A paid plan is paid first with the payment form of Stripe, in test mode, and the company is subscribed
 * with the payment that succeeded.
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
export class PlanList implements OnInit, OnDestroy {
  protected readonly store = inject(SubscriptionsStore);
  private readonly notifier = inject(Notifier);
  private readonly router = inject(Router);
  private readonly paymentGateway = inject(StripePaymentGateway);
  protected readonly currencySymbol = currencySymbol;
  protected readonly contactSalesUrl = `${environment.landingPageUrl}/contact.html`;

  /**
   * Vehicles to cover, starting from those of the current subscription.
   */
  protected readonly vehicles = linkedSignal(() => this.store.current()?.vehicles ?? 1);

  protected readonly selected = signal<Plan | null>(null);

  protected readonly selectedTotal = computed(() => this.selected()?.monthlyTotalFor(this.vehicles()) ?? null);

  protected readonly selectedIsPaid = computed(() => (this.selectedTotal() ?? 0) > 0);

  private readonly paymentHost = viewChild<ElementRef<HTMLElement>>('paymentHost');

  /**
   * Whether the payment form is shown and can be submitted.
   */
  protected readonly paymentReady = signal(false);

  /**
   * Whether the payment is being confirmed with Stripe.
   */
  protected readonly paying = signal(false);

  /**
   * Payment that already succeeded, kept so a failed subscription can be retried without paying again.
   */
  private confirmedPaymentId: string | null = null;

  constructor() {
    effect(() => {
      const host = this.paymentHost()?.nativeElement;
      const payment = this.store.payment();
      if (!host || !payment) return;
      untracked(() => this.mountPaymentForm(host, payment.clientSecret));
    });
  }

  ngOnInit(): void {
    this.store.load();
  }

  ngOnDestroy(): void {
    this.forgetPayment();
  }

  changeVehicles = (value: string): void => {
    const vehicles = Math.floor(Number(value));
    this.vehicles.set(Number.isFinite(vehicles) && vehicles >= 1 ? vehicles : 1);
    this.cancelChoice();
  };

  isCurrent = (plan: Plan): boolean => this.store.current()?.matches(plan.code, this.vehicles()) ?? false;

  isCurrentPlan = (plan: Plan): boolean => this.store.current()?.planCode === plan.code;

  canChoose = (plan: Plan): boolean => plan.selfService && plan.covers(this.vehicles()) && !this.isCurrent(plan);

  choose = (plan: Plan): void => {
    this.forgetPayment();
    this.selected.set(plan);
  };

  cancelChoice = (): void => {
    this.forgetPayment();
    this.selected.set(null);
  };

  /**
   * Starts the payment of the paid plan chosen, which shows its payment form.
   */
  startPayment = (): void => {
    const plan = this.selected();
    if (!plan) return;
    this.store.startPayment({ planCode: plan.code, vehicles: this.vehicles() }, (error) => {
      if (error) this.notifier.error(error);
    });
  };

  /**
   * Confirms the payment with Stripe and, once it succeeded, subscribes the company with it.
   */
  pay = async (): Promise<void> => {
    const payment = this.store.payment();
    if (!payment || this.paying()) return;
    if (this.confirmedPaymentId) {
      this.subscribe(this.confirmedPaymentId);
      return;
    }
    this.paying.set(true);
    const confirmation = await this.paymentGateway.confirm();
    this.paying.set(false);
    if (!confirmation.succeeded) {
      this.notifier.error(confirmation.message ?? 'subscriptions.payment.notConfirmed');
      return;
    }
    this.confirmedPaymentId = confirmation.paymentId;
    this.subscribe(confirmation.paymentId);
  };


  confirm = (): void => this.subscribe();

  private subscribe(paymentId?: string): void {
    const plan = this.selected();
    if (!plan) return;
    this.store.subscribe({ planCode: plan.code, vehicles: this.vehicles(), paymentId }, (error) => {
      if (error) {
        this.notifier.error(error);
        return;
      }
      this.forgetPayment();
      this.selected.set(null);
      this.notifier.success('subscriptions.notifications.subscribed');
      this.router.navigate(['/subscriptions']).then();
    });
  }

  private mountPaymentForm(host: HTMLElement, clientSecret: string): void {
    this.paymentReady.set(false);
    this.paymentGateway
      .mount(host, clientSecret)
      .then((mounted) => {
        if (mounted) this.paymentReady.set(true);
        else this.notifier.error('subscriptions.payment.unavailable');
      })
      .catch(() => this.notifier.error('subscriptions.payment.unavailable'));
  }

  private forgetPayment(): void {
    this.confirmedPaymentId = null;
    this.paymentGateway.unmount();
    this.paymentReady.set(false);
    this.store.clearPayment();
  }
}
