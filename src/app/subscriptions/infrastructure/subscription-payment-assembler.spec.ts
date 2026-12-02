import { PlanCode } from '../domain/model/plan-code.enum';
import { SubscriptionAssembler } from './subscription-assembler';
import { SubscriptionPaymentAssembler } from './subscription-payment-assembler';

describe('SubscriptionPaymentAssembler', () => {
  const assembler = new SubscriptionPaymentAssembler();

  it('maps the payment resource to the payment of the plan', () => {
    const payment = assembler.toEntityFromResource({
      id: 'pi_test_1',
      clientSecret: 'pi_test_1_secret_abc',
      planCode: 'PREMIUM',
      vehicles: 20,
      amount: 300,
      currency: 'PEN',
    });

    expect(payment.id).toBe('pi_test_1');
    expect(payment.clientSecret).toBe('pi_test_1_secret_abc');
    expect(payment.amount).toBe(300);
    expect(payment.isFor(PlanCode.PREMIUM, 20)).toBe(true);
    expect(payment.isFor(PlanCode.PREMIUM, 21)).toBe(false);
  });

  it('sends the plan and vehicles to start a payment', () => {
    expect(assembler.toRequestFromCommand({ planCode: PlanCode.PREMIUM, vehicles: 20 })).toEqual({
      planCode: 'PREMIUM',
      vehicles: 20,
    });
  });
});

describe('SubscriptionAssembler', () => {
  const assembler = new SubscriptionAssembler();

  it('sends the payment that succeeded with the subscription', () => {
    expect(assembler.toRequestFromCommand({ planCode: PlanCode.PREMIUM, vehicles: 20, paymentId: 'pi_test_1' })).toEqual({
      planCode: 'PREMIUM',
      vehicles: 20,
      paymentId: 'pi_test_1',
    });
  });

  it('sends no payment for the free plan', () => {
    expect(assembler.toRequestFromCommand({ planCode: PlanCode.FREE, vehicles: 3 })).toEqual({
      planCode: 'FREE',
      vehicles: 3,
    });
  });
});
