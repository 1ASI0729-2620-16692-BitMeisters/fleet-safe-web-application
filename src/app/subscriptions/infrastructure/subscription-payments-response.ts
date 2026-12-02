import { BaseResource } from '../../shared/infrastructure/base-response';

/**
 * Resource describing a payment started to subscribe to a paid plan.
 */
export interface SubscriptionPaymentResource extends BaseResource {
  id: string;
  clientSecret: string;
  planCode: string;
  vehicles: number;
  amount: number;
  currency: string;
}

/**
 * Request sent to start the payment of a paid plan.
 */
export interface CreateSubscriptionPaymentRequest {
  planCode: string;
  vehicles: number;
}
