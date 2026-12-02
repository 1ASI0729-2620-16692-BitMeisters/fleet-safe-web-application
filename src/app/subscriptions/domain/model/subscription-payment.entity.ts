import { BaseEntity } from '../../../shared/domain/model/base-entity';
import { PlanCode } from './plan-code.enum';

/**
 * Payment started with the payment provider to subscribe to a paid plan. The client secret lets the
 * browser confirm it, and once it succeeds its id is sent with the subscription.
 */
export class SubscriptionPayment implements BaseEntity {
  #id: string;
  #clientSecret: string;
  #planCode: PlanCode;
  #vehicles: number;
  #amount: number;
  #currency: string;

  constructor(props: {
    id: string;
    clientSecret: string;
    planCode: PlanCode;
    vehicles: number;
    amount: number;
    currency: string;
  }) {
    this.#id = props.id;
    this.#clientSecret = props.clientSecret;
    this.#planCode = props.planCode;
    this.#vehicles = props.vehicles;
    this.#amount = props.amount;
    this.#currency = props.currency;
  }

  get id(): string {
    return this.#id;
  }

  get clientSecret(): string {
    return this.#clientSecret;
  }

  get planCode(): PlanCode {
    return this.#planCode;
  }

  get vehicles(): number {
    return this.#vehicles;
  }

  get amount(): number {
    return this.#amount;
  }

  get currency(): string {
    return this.#currency;
  }

  /**
   * Whether the payment was started for this plan and number of vehicles.
   */
  isFor = (planCode: PlanCode, vehicles: number): boolean =>
    this.#planCode === planCode && this.#vehicles === vehicles;
}
