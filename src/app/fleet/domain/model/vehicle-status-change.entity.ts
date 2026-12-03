import { BaseEntity } from '../../../shared/domain/model/base-entity';
import { StatusChangeOrigin } from './status-change-origin.enum';
import { VehicleStatus } from './vehicle-status.enum';

/**
 * Change of the operational status of a vehicle, as Fleet Management shows it in the status history
 * of the vehicle detail (US37).
 *
 * @remarks
 * It is a read-only summary of the Evaluation context. The identifier is the one of the operational
 * authorization that set the status. The previous status is null for the first change of the vehicle,
 * and the reason is only given when a block was lifted.
 */
export class VehicleStatusChange implements BaseEntity {
  readonly #id: string;
  readonly #inspectionId: string | null;
  readonly #origin: StatusChangeOrigin;
  readonly #previousStatus: VehicleStatus | null;
  readonly #status: VehicleStatus;
  readonly #reason: string | null;
  readonly #changedAt: string;

  constructor(props: {
    id: string;
    inspectionId: string | null;
    origin: StatusChangeOrigin;
    previousStatus: VehicleStatus | null;
    status: VehicleStatus;
    reason: string | null;
    changedAt: string;
  }) {
    this.#id = props.id;
    this.#inspectionId = props.inspectionId;
    this.#origin = props.origin;
    this.#previousStatus = props.previousStatus;
    this.#status = props.status;
    this.#reason = props.reason;
    this.#changedAt = props.changedAt;
  }

  get id(): string {
    return this.#id;
  }

  get inspectionId(): string | null {
    return this.#inspectionId;
  }

  get origin(): StatusChangeOrigin {
    return this.#origin;
  }

  get previousStatus(): VehicleStatus | null {
    return this.#previousStatus;
  }

  get status(): VehicleStatus {
    return this.#status;
  }

  get reason(): string | null {
    return this.#reason;
  }

  get changedAt(): string {
    return this.#changedAt;
  }
}
