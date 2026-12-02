import { BaseEntity } from '../../../shared/domain/model/base-entity';
import { PlanCode } from './plan-code.enum';

/**
 * A plan of the catalog, priced per vehicle and per month.
 */
export class Plan implements BaseEntity {
  #code: PlanCode;
  #monthlyPricePerVehicle: number | null;
  #currency: string;
  #maxVehicles: number | null;
  #selfService: boolean;
  #features: string[];

  constructor(props: {
    code: PlanCode;
    monthlyPricePerVehicle: number | null;
    currency: string;
    maxVehicles: number | null;
    selfService: boolean;
    features: string[];
  }) {
    this.#code = props.code;
    this.#monthlyPricePerVehicle = props.monthlyPricePerVehicle;
    this.#currency = props.currency;
    this.#maxVehicles = props.maxVehicles;
    this.#selfService = props.selfService;
    this.#features = [...props.features];
  }

  get id(): string {
    return this.#code;
  }

  get code(): PlanCode {
    return this.#code;
  }

  get monthlyPricePerVehicle(): number | null {
    return this.#monthlyPricePerVehicle;
  }

  get currency(): string {
    return this.#currency;
  }

  get maxVehicles(): number | null {
    return this.#maxVehicles;
  }

  /**
   * Whether an administrator can subscribe without contacting sales.
   */
  get selfService(): boolean {
    return this.#selfService;
  }

  get features(): string[] {
    return [...this.#features];
  }

  get isFree(): boolean {
    return this.#monthlyPricePerVehicle === 0;
  }

  covers(vehicles: number): boolean {
    return this.#maxVehicles === null || vehicles <= this.#maxVehicles;
  }

  /**
   * Price per month of the given number of vehicles, or null when it is agreed with sales.
   */
  monthlyTotalFor(vehicles: number): number | null {
    return this.#monthlyPricePerVehicle === null ? null : this.#monthlyPricePerVehicle * vehicles;
  }
}
