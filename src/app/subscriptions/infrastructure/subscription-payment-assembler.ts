import { CreateSubscriptionPaymentCommand } from '../domain/model/create-subscription-payment.command';
import { PlanCode } from '../domain/model/plan-code.enum';
import { SubscriptionPayment } from '../domain/model/subscription-payment.entity';
import { CreateSubscriptionPaymentRequest, SubscriptionPaymentResource } from './subscription-payments-response';

/**
 * Maps payment resources to domain entities and commands to requests.
 */
export class SubscriptionPaymentAssembler {
  toEntityFromResource = (resource: SubscriptionPaymentResource): SubscriptionPayment =>
    new SubscriptionPayment({
      id: resource.id,
      clientSecret: resource.clientSecret,
      planCode: resource.planCode as PlanCode,
      vehicles: resource.vehicles,
      amount: resource.amount,
      currency: resource.currency,
    });

  toRequestFromCommand = (command: CreateSubscriptionPaymentCommand): CreateSubscriptionPaymentRequest => ({
    planCode: command.planCode,
    vehicles: command.vehicles,
  });
}
