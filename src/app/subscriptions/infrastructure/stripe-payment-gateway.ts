import { Injectable } from '@angular/core';
import { Stripe, StripeElements, loadStripe } from '@stripe/stripe-js';
import { environment } from '../../../environments/environment';

/**
 * Outcome of confirming a payment: the id of the payment that succeeded, or the message of the
 * payment provider when it was declined (null when it gave none).
 */
export type PaymentConfirmation = { succeeded: true; paymentId: string } | { succeeded: false; message: string | null };

/**
 * Shows the payment form of Stripe and confirms the payment in the browser, so card details never
 * reach the backend. Works in test mode with the publishable key of the environment.
 */
@Injectable({ providedIn: 'root' })
export class StripePaymentGateway {
  private stripePromise: Promise<Stripe | null> | null = null;
  private stripe: Stripe | null = null;
  private elements: StripeElements | null = null;

  /**
   * Mounts the payment form of the payment started into the host element.
   *
   * @returns whether the form could be shown
   */
  mount = async (host: HTMLElement, clientSecret: string): Promise<boolean> => {
    this.unmount();
    this.stripePromise ??= loadStripe(environment.stripePublishableKey);
    this.stripe = await this.stripePromise;
    if (!this.stripe) return false;
    this.elements = this.stripe.elements({ clientSecret, appearance: { theme: 'stripe' } });
    this.elements.create('payment').mount(host);
    return true;
  };

  confirm = async (): Promise<PaymentConfirmation> => {
    if (!this.stripe || !this.elements) return { succeeded: false, message: null };
    const { error, paymentIntent } = await this.stripe.confirmPayment({
      elements: this.elements,
      confirmParams: { return_url: window.location.href },
      redirect: 'if_required',
    });
    if (error) return { succeeded: false, message: error.message ?? null };
    return paymentIntent?.status === 'succeeded'
      ? { succeeded: true, paymentId: paymentIntent.id }
      : { succeeded: false, message: null };
  };

  unmount = (): void => {
    this.elements?.getElement('payment')?.destroy();
    this.elements = null;
  };
}
