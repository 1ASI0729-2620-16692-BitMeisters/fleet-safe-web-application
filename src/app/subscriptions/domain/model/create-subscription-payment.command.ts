import { PlanCode } from './plan-code.enum';

/**
 * Starts the payment of a paid plan for a number of vehicles.
 */
export interface CreateSubscriptionPaymentCommand {
  planCode: PlanCode;
  vehicles: number;
}
