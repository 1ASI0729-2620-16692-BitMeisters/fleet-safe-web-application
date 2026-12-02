import { BaseResource } from '../../shared/infrastructure/base-response';

/**
 * Resource describing the subscription of a company.
 */
export interface SubscriptionResource extends BaseResource {
  id: string;
  companyId: string;
  planCode: string;
  vehicles: number;
  monthlyTotal: number | null;
  currency: string;
  status: string;
  startedAt: string;
  renewsAt: string | null;
  cancelledAt: string | null;
}

/**
 * Request sent to subscribe the company to a plan.
 */
export interface SubscribeRequest {
  planCode: string;
  vehicles: number;
  paymentId?: string;
}

/**
 * Request sent to change the status of a subscription.
 */
export interface UpdateSubscriptionRequest {
  status: 'CANCELLED';
}
