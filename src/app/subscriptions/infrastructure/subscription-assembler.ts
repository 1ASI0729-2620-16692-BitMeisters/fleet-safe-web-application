import { PlanCode } from '../domain/model/plan-code.enum';
import { SubscribeCommand } from '../domain/model/subscribe.command';
import { SubscriptionStatus } from '../domain/model/subscription-status.enum';
import { Subscription } from '../domain/model/subscription.entity';
import { SubscribeRequest, SubscriptionResource } from './subscriptions-response';

/**
 * Maps subscription resources to domain entities and commands to requests.
 */
export class SubscriptionAssembler {
  toEntityFromResource = (resource: SubscriptionResource): Subscription =>
    new Subscription({
      id: resource.id,
      planCode: resource.planCode as PlanCode,
      vehicles: resource.vehicles,
      monthlyTotal: resource.monthlyTotal,
      currency: resource.currency,
      status: resource.status as SubscriptionStatus,
      startedAt: new Date(resource.startedAt),
      renewsAt: resource.renewsAt ? new Date(resource.renewsAt) : null,
      cancelledAt: resource.cancelledAt ? new Date(resource.cancelledAt) : null,
    });

  toRequestFromCommand = (command: SubscribeCommand): SubscribeRequest => ({
    planCode: command.planCode,
    vehicles: command.vehicles,
    ...(command.paymentId ? { paymentId: command.paymentId } : {}),
  });
}
