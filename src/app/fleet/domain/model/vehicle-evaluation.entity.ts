import { BaseEntity } from '../../../shared/domain/model/base-entity';
import { VehicleStatus } from './vehicle-status.enum';

/**
 * Operational status that the evaluation of an inspection gave to a vehicle, as Fleet Management
 * shows it next to the inspection in the history (US35).
 *
 * @remarks
 * It is a read-only summary. The evaluation belongs to the Evaluation context, so the inspection
 * is referenced by identifier. The identifier is the one of the evaluation.
 */
export class VehicleEvaluation implements BaseEntity {
  readonly #id: string;
  readonly #inspectionId: string;
  readonly #status: VehicleStatus;
  readonly #evaluatedAt: string;

  constructor(props: {
    id: string;
    inspectionId: string;
    status: VehicleStatus;
    evaluatedAt: string;
  }) {
    this.#id = props.id;
    this.#inspectionId = props.inspectionId;
    this.#status = props.status;
    this.#evaluatedAt = props.evaluatedAt;
  }

  get id(): string {
    return this.#id;
  }

  get inspectionId(): string {
    return this.#inspectionId;
  }

  get status(): VehicleStatus {
    return this.#status;
  }

  get evaluatedAt(): string {
    return this.#evaluatedAt;
  }
}
