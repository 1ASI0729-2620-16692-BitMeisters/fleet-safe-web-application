import { BaseEntity } from '../../../shared/domain/model/base-entity';

/**
 * Line of a vehicle's incident history, as Fleet Management shows it in the vehicle detail (US31).
 *
 * @remarks
 * It is a read-only summary. The incident itself belongs to the Incident Management context, so
 * only what the history needs is kept. The severity and the status are the texts published by that
 * context ('LOW' to 'CRITICAL'; 'REGISTERED', 'IN_REVIEW', 'RESOLVED', 'CLOSED'). The counts say
 * how many corrective actions and repairs were registered for the incident.
 */
export class VehicleIncidentSummary implements BaseEntity {
  readonly #id: string;
  readonly #vehicleId: string;
  readonly #description: string;
  readonly #severity: string;
  readonly #status: string;
  readonly #reportedAt: string;
  readonly #resolutionType: string | null;
  readonly #resolvedAt: string | null;
  readonly #correctiveActionCount: number;
  readonly #repairCount: number;

  constructor(props: {
    id: string;
    vehicleId: string;
    description: string;
    severity: string;
    status: string;
    reportedAt: string;
    resolutionType: string | null;
    resolvedAt: string | null;
    correctiveActionCount: number;
    repairCount: number;
  }) {
    this.#id = props.id;
    this.#vehicleId = props.vehicleId;
    this.#description = props.description;
    this.#severity = props.severity;
    this.#status = props.status;
    this.#reportedAt = props.reportedAt;
    this.#resolutionType = props.resolutionType;
    this.#resolvedAt = props.resolvedAt;
    this.#correctiveActionCount = props.correctiveActionCount;
    this.#repairCount = props.repairCount;
  }

  get id(): string {
    return this.#id;
  }

  get vehicleId(): string {
    return this.#vehicleId;
  }

  get description(): string {
    return this.#description;
  }

  get severity(): string {
    return this.#severity;
  }

  get status(): string {
    return this.#status;
  }

  get reportedAt(): string {
    return this.#reportedAt;
  }

  get resolutionType(): string | null {
    return this.#resolutionType;
  }

  get resolvedAt(): string | null {
    return this.#resolvedAt;
  }

  get correctiveActionCount(): number {
    return this.#correctiveActionCount;
  }

  get repairCount(): number {
    return this.#repairCount;
  }

  /** Whether the incident was already resolved or closed. */
  get isResolved(): boolean {
    return this.#status === 'RESOLVED' || this.#status === 'CLOSED';
  }
}
