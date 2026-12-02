import { BaseEntity } from '../../../shared/domain/model/base-entity';
import { PlanCode } from './plan-code.enum';
import { SubscriptionStatus } from './subscription-status.enum';

/**
 * The plan the company is subscribed to and the vehicles it covers.
 */
export class Subscription implements BaseEntity {
  #id: string;
  #planCode: PlanCode;
  #vehicles: number;
  #monthlyTotal: number | null;
  #currency: string;
  #status: SubscriptionStatus;
  #startedAt: Date;
  #renewsAt: Date | null;
  #cancelledAt: Date | null;

  constructor(props: {
    id: string;
    planCode: PlanCode;
    vehicles: number;
    monthlyTotal: number | null;
    currency: string;
    status: SubscriptionStatus;
    startedAt: Date;
    renewsAt: Date | null;
    cancelledAt: Date | null;
  }) {
    this.#id = props.id;
    this.#planCode = props.planCode;
    this.#vehicles = props.vehicles;
    this.#monthlyTotal = props.monthlyTotal;
    this.#currency = props.currency;
    this.#status = props.status;
    this.#startedAt = props.startedAt;
    this.#renewsAt = props.renewsAt;
    this.#cancelledAt = props.cancelledAt;
  }

  get id(): string {
    return this.#id;
  }

  get planCode(): PlanCode {
    return this.#planCode;
  }

  get vehicles(): number {
    return this.#vehicles;
  }

  get monthlyTotal(): number | null {
    return this.#monthlyTotal;
  }

  get currency(): string {
    return this.#currency;
  }

  get status(): SubscriptionStatus {
    return this.#status;
  }

  get startedAt(): Date {
    return this.#startedAt;
  }

  get renewsAt(): Date | null {
    return this.#renewsAt;
  }

  get cancelledAt(): Date | null {
    return this.#cancelledAt;
  }

  get isActive(): boolean {
    return this.#status === SubscriptionStatus.ACTIVE;
  }

  /**
   * Whether the subscription already has this plan for this number of vehicles.
   */
  matches(planCode: PlanCode, vehicles: number): boolean {
    return this.#planCode === planCode && this.#vehicles === vehicles;
  }
}
