import { Vehicle } from './vehicle.entity';
import { VehicleStatus } from './vehicle-status.enum';
import { localDate } from './local-date';

/**
 * Document of a vehicle that is about to expire, as Fleet Management receives it from Vehicle
 * Documentation. The document type is referenced by identifier.
 */
export interface ExpiringDocumentSource {
  readonly id: string;
  readonly vehicleId: string;
  readonly documentTypeId: string;
  readonly number: string;
  /** Last day of validity, as `yyyy-MM-dd`. */
  readonly expirationDate: string;
}

/** Expiring document of a vehicle of the report, ready to be listed. */
export interface FleetReportDocument {
  readonly id: string;
  readonly vehicleId: string;
  readonly plate: string;
  readonly documentTypeName: string;
  readonly number: string;
  readonly expirationDate: string;
  readonly daysLeft: number;
}

const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * Report of the condition of the vehicles of one fleet, or of all of them (US36): the totals by
 * status, the vehicles that are not enabled and the documents that are about to expire.
 *
 * @remarks
 * It only reads. The condition of each vehicle comes from its last evaluation and the validity of
 * each document from Vehicle Documentation.
 */
export class FleetReport {
  readonly #vehicles: readonly Vehicle[];
  readonly #documents: readonly FleetReportDocument[];

  private constructor(vehicles: readonly Vehicle[], documents: readonly FleetReportDocument[]) {
    this.#vehicles = vehicles;
    this.#documents = documents;
  }

  /**
   * Builds the report of a fleet.
   *
   * @param props.fleetId - Fleet to report on, or `null` for every fleet.
   * @param props.vehicles - Every vehicle of the company.
   * @param props.documents - Documents that are about to expire, of every vehicle.
   * @param props.documentTypeNames - Name of each document type, by identifier.
   * @param props.today - Local day the days left are counted from. Today when it is not given.
   */
  static of(props: {
    fleetId: string | null;
    vehicles: readonly Vehicle[];
    documents: readonly ExpiringDocumentSource[];
    documentTypeNames: ReadonlyMap<string, string>;
    today?: string;
  }): FleetReport {
    const today = props.today ?? localDate();
    const vehicles = props.vehicles.filter(
      (vehicle) => props.fleetId === null || vehicle.fleetId === props.fleetId,
    );
    const plates = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.plate] as const));

    const documents = props.documents
      .filter((document) => plates.has(document.vehicleId))
      .map<FleetReportDocument>((document) => ({
        id: document.id,
        vehicleId: document.vehicleId,
        plate: plates.get(document.vehicleId) ?? '',
        documentTypeName: props.documentTypeNames.get(document.documentTypeId) ?? '',
        number: document.number,
        expirationDate: document.expirationDate,
        daysLeft: Math.round(
          (Date.parse(document.expirationDate) - Date.parse(today)) / MILLISECONDS_PER_DAY,
        ),
      }))
      .sort(
        (a, b) =>
          a.expirationDate.localeCompare(b.expirationDate) || a.plate.localeCompare(b.plate),
      );

    return new FleetReport(vehicles, documents);
  }

  /** Number of vehicles of the report. */
  get totalVehicles(): number {
    return this.#vehicles.length;
  }

  /** Number of vehicles in each status. */
  get totals(): Record<VehicleStatus, number> {
    const totals: Record<VehicleStatus, number> = {
      [VehicleStatus.ENABLED]: 0,
      [VehicleStatus.OBSERVED]: 0,
      [VehicleStatus.NOT_ENABLED]: 0,
    };
    for (const vehicle of this.#vehicles) totals[vehicle.currentStatus] += 1;
    return totals;
  }

  /** Vehicles that may not operate, by plate. */
  get notEnabledVehicles(): Vehicle[] {
    return this.#vehicles
      .filter((vehicle) => vehicle.currentStatus === VehicleStatus.NOT_ENABLED)
      .sort((a, b) => a.plate.localeCompare(b.plate));
  }

  /** Documents about to expire, the soonest first. */
  get expiringDocuments(): FleetReportDocument[] {
    return [...this.#documents];
  }
}
