import { PlanCode } from './plan-code.enum';

/**
 * Subscribes the company of the administrator to a plan for a number of vehicles.
 */
export interface SubscribeCommand {
  planCode: PlanCode;
  vehicles: number;
}
