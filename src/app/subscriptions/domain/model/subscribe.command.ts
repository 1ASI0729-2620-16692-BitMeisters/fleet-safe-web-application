import { PlanCode } from './plan-code.enum';

/**
 * Subscribes the company of the administrator to a plan for a number of vehicles.
 * A paid plan carries the id of the payment that succeeded.
 */
export interface SubscribeCommand {
  planCode: PlanCode;
  vehicles: number;
  paymentId?: string;
}
