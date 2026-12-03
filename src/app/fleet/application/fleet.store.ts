import { computed, inject, Injectable, Signal, signal } from '@angular/core';
import { forkJoin, Observable, retry, Subscription } from 'rxjs';

import { Notifier } from '../../shared/application/notifier';
import { Inspection } from '../../inspection/domain/model/inspection.entity';
import { DocumentStatus } from '../../vehicle-documentation/domain/model/document-status.enum';
import { FleetApi } from '../infrastructure/fleet-api';
import { FleetRequestError } from '../infrastructure/fleet-request-error';
import { ExpiringDocumentSource } from '../domain/model/fleet-report';
import { AssignVehicleCommand } from '../domain/model/assign-vehicle.command';
import { Company } from '../domain/model/company.entity';
import { Driver } from '../domain/model/driver.entity';
import { EndVehicleAssignmentCommand } from '../domain/model/end-vehicle-assignment.command';
import { Fleet } from '../domain/model/fleet.entity';
import {
  InspectionPeriod,
  inspectionRangeOf,
  NO_INSPECTION_PERIOD,
} from '../domain/model/inspection-period';
import { RegisterDriverCommand } from '../domain/model/register-driver.command';
import { RegisterVehicleCommand } from '../domain/model/register-vehicle.command';
import { UpdateVehicleCommand } from '../domain/model/update-vehicle.command';
import type { VehicleAssignment } from '../domain/model/vehicle-assignment.entity';
import { VehicleAssignmentPolicy } from '../domain/model/vehicle-assignment.policy';
import { VehicleIncidentSummary } from '../domain/model/vehicle-incident-summary.entity';
import { VehicleInspectionSummary } from '../domain/model/vehicle-inspection-summary.entity';
import { VehicleStatusChange } from '../domain/model/vehicle-status-change.entity';
import { VehicleStatus } from '../domain/model/vehicle-status.enum';
import { Vehicle } from '../domain/model/vehicle.entity';

const USER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LICENSE_NUMBER_MAX_LENGTH = 20;

/**
 * Describes a fleet together with the company that owns it and the condition of its vehicles.
 */
export interface FleetOverview {
  readonly fleet: Fleet;
  readonly company: Company | undefined;
  readonly vehicleCount: number;
  readonly enabledCount: number;
  readonly observedCount: number;
  readonly notEnabledCount: number;
}

/**
 * Holds the application state of Fleet Management and coordinates its use cases.
 *
 * @remarks
 * Errors are exposed as translation keys so views never show raw technical messages. Failures to
 * load data are published in {@link FleetStore.error}; the outcome of a user action (a rejected
 * rule or a failed save) is published in {@link FleetStore.actionError}.
 */
@Injectable({
  providedIn: 'root',
})
export class FleetStore {
  private readonly fleetApi = inject(FleetApi);
  private readonly notifier = inject(Notifier);

  private readonly companiesSignal = signal<Company[]>([]);
  readonly companies = this.companiesSignal.asReadonly();

  private readonly fleetsSignal = signal<Fleet[]>([]);
  readonly fleets = this.fleetsSignal.asReadonly();

  private readonly vehiclesSignal = signal<Vehicle[]>([]);
  readonly vehicles = this.vehiclesSignal.asReadonly();

  private readonly driversSignal = signal<Driver[]>([]);
  readonly drivers = this.driversSignal.asReadonly();

  private readonly vehicleAssignmentsSignal = signal<VehicleAssignment[]>([]);
  readonly vehicleAssignments = this.vehicleAssignmentsSignal.asReadonly();

  private readonly vehicleInspectionsSignal = signal<Record<string, VehicleInspectionSummary[]>>(
    {},
  );
  readonly vehicleInspections = this.vehicleInspectionsSignal.asReadonly();

  private readonly inspectionEvaluationsSignal = signal<Record<string, VehicleStatus>>({});
  /** Status that the evaluation gave to the vehicle, by identifier of the inspection. */
  readonly inspectionEvaluations = this.inspectionEvaluationsSignal.asReadonly();

  private readonly vehicleIncidentsSignal = signal<Record<string, VehicleIncidentSummary[]>>({});
  /** Incident history of each vehicle that was opened, from the latest report to the oldest. */
  readonly vehicleIncidents = this.vehicleIncidentsSignal.asReadonly();

  private readonly incidentsErrorsSignal = signal<Record<string, string>>({});
  /** Translation key of the error that the incident history of each vehicle raised, if any. */
  readonly incidentsErrors = this.incidentsErrorsSignal.asReadonly();

  private readonly vehicleStatusChangesSignal = signal<Record<string, VehicleStatusChange[]>>({});
  /** Status history of each vehicle that was opened, most recent change first. */
  readonly vehicleStatusChanges = this.vehicleStatusChangesSignal.asReadonly();

  private readonly statusChangesErrorsSignal = signal<Record<string, string>>({});
  /** Translation key of the error that the status history of each vehicle raised, if any. */
  readonly statusChangesErrors = this.statusChangesErrorsSignal.asReadonly();

  private readonly inspectionDetailSignal = signal<Inspection | null>(null);
  /** Inspection opened from the history of a vehicle, with its results. */
  readonly inspectionDetail = this.inspectionDetailSignal.asReadonly();

  private readonly inspectionDetailLoadingSignal = signal<boolean>(false);
  readonly inspectionDetailLoading = this.inspectionDetailLoadingSignal.asReadonly();

  private readonly inspectionDetailErrorSignal = signal<string | null>(null);
  readonly inspectionDetailError = this.inspectionDetailErrorSignal.asReadonly();

  private readonly expiringDocumentsSignal = signal<ExpiringDocumentSource[]>([]);
  /** Documents of every vehicle that are about to expire, for the fleet report (US36). */
  readonly expiringDocuments = this.expiringDocumentsSignal.asReadonly();

  private readonly documentTypeNamesSignal = signal<ReadonlyMap<string, string>>(new Map());
  /** Name of each document type, by identifier. */
  readonly documentTypeNames = this.documentTypeNamesSignal.asReadonly();

  private readonly reportDocumentsLoadingSignal = signal<boolean>(false);
  readonly reportDocumentsLoading = this.reportDocumentsLoadingSignal.asReadonly();

  private readonly reportDocumentsErrorSignal = signal<string | null>(null);
  readonly reportDocumentsError = this.reportDocumentsErrorSignal.asReadonly();

  private readonly loadingSignal = signal<boolean>(false);
  readonly loading = this.loadingSignal.asReadonly();

  private readonly loadedSignal = signal<boolean>(false);
  readonly loaded = this.loadedSignal.asReadonly();

  private readonly savingSignal = signal<boolean>(false);
  readonly saving = this.savingSignal.asReadonly();

  private readonly inspectionsLoadingSignal = signal<boolean>(false);
  readonly inspectionsLoading = this.inspectionsLoadingSignal.asReadonly();

  private readonly errorSignal = signal<string | null>(null);
  readonly error = this.errorSignal.asReadonly();

  private readonly actionErrorSignal = signal<string | null>(null);
  readonly actionError = this.actionErrorSignal.asReadonly();

  private readonly inspectionsErrorSignal = signal<string | null>(null);
  readonly inspectionsError = this.inspectionsErrorSignal.asReadonly();

  readonly companiesById = computed(
    () =>
      new Map<string, Company>(this.companies().map((company) => [company.id, company] as const)),
  );

  readonly fleetsById = computed(
    () => new Map<string, Fleet>(this.fleets().map((fleet) => [fleet.id, fleet] as const)),
  );

  readonly vehiclesById = computed(
    () =>
      new Map<string, Vehicle>(this.vehicles().map((vehicle) => [vehicle.id, vehicle] as const)),
  );

  readonly driversById = computed(
    () => new Map<string, Driver>(this.drivers().map((driver) => [driver.id, driver] as const)),
  );

  readonly companyCount = computed(() => this.companies().length);

  readonly fleetCount = computed(() => this.fleets().length);

  readonly vehicleCount = computed(() => this.vehicles().length);

  readonly driverCount = computed(() => this.drivers().length);

  readonly activeAssignments = computed(() => {
    const now = new Date();
    return this.vehicleAssignments().filter((assignment) => assignment.isActiveOn(now));
  });

  readonly activeAssignmentCount = computed(() => this.activeAssignments().length);

  /**
   * Vehicles that no driver is using at the moment, whatever their operational condition.
   * Whether they may be assigned is decided by {@link VehicleAssignmentPolicy}.
   */
  readonly availableVehicles = computed(() => {
    const assignments = this.vehicleAssignments();
    const now = new Date();
    return this.vehicles().filter(
      (vehicle) => vehicle.getActiveAssignment(assignments, now) === null,
    );
  });

  /**
   * Drivers that have no vehicle at the moment, whatever the state of their license.
   * Whether they may receive a vehicle is decided by {@link VehicleAssignmentPolicy}.
   */
  readonly availableDrivers = computed(() => {
    const assignments = this.vehicleAssignments();
    const now = new Date();
    return this.drivers().filter((driver) => driver.getActiveAssignment(assignments, now) === null);
  });

  readonly vehicleStatusSummary = computed<Record<VehicleStatus, number>>(() => {
    const summary: Record<VehicleStatus, number> = {
      [VehicleStatus.ENABLED]: 0,
      [VehicleStatus.OBSERVED]: 0,
      [VehicleStatus.NOT_ENABLED]: 0,
    };
    for (const vehicle of this.vehicles()) {
      summary[vehicle.currentStatus] += 1;
    }
    return summary;
  });

  readonly fleetOverviews = computed<FleetOverview[]>(() => {
    const vehicles = this.vehicles();
    const companies = this.companiesById();

    return this.fleets().map((fleet) => ({
      fleet,
      company: companies.get(fleet.companyId),
      vehicleCount: fleet.countVehicles(vehicles),
      enabledCount: fleet.countByStatus(vehicles, VehicleStatus.ENABLED),
      observedCount: fleet.countByStatus(vehicles, VehicleStatus.OBSERVED),
      notEnabledCount: fleet.countByStatus(vehicles, VehicleStatus.NOT_ENABLED),
    }));
  });

  constructor() {
    this.load();
  }

  /**
   * Loads the data again, unless it is already on its way. Other bounded contexts change the
   * status of a vehicle, so what was loaded earlier may be out of date.
   */
  refresh = (): void => {
    if (!this.loadingSignal()) this.load();
  };

  getVehicleById = (id: string): Signal<Vehicle | undefined> =>
    computed(() => this.vehiclesById().get(id));

  getDriverById = (id: string): Signal<Driver | undefined> =>
    computed(() => this.driversById().get(id));

  getFleetById = (id: string): Signal<Fleet | undefined> =>
    computed(() => this.fleetsById().get(id));

  /**
   * Loads every collection of the context at once so the views always see a consistent snapshot.
   */
  load = (): void => {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    forkJoin({
      companies: this.fleetApi.getCompanies(),
      fleets: this.fleetApi.getFleets(),
      vehicles: this.fleetApi.getVehicles(),
      drivers: this.fleetApi.getDrivers(),
      vehicleAssignments: this.fleetApi.getVehicleAssignments(),
    })
      .pipe(retry(2))
      .subscribe({
        next: ({ companies, fleets, vehicles, drivers, vehicleAssignments }) => {
          this.companiesSignal.set(companies);
          this.fleetsSignal.set(fleets);
          this.vehiclesSignal.set(vehicles);
          this.driversSignal.set(drivers);
          this.vehicleAssignmentsSignal.set(vehicleAssignments);
          this.loadedSignal.set(true);
          this.loadingSignal.set(false);
        },
        error: () => {
          this.errorSignal.set('fleet.errors.loadFailed');
          this.loadingSignal.set(false);
        },
      });
  };

  /** Request of the history of each vehicle that is still on its way. */
  private readonly inspectionsRequests = new Map<string, Subscription>();

  /**
   * Loads the documents that are about to expire, which Vehicle Documentation owns, for the fleet
   * report (US36).
   *
   * @remarks
   * It is apart from {@link FleetStore.load}, so the rest of Fleet Management keeps working when
   * the documents cannot be read.
   * */
  loadReportDocuments = (): void => {
    this.reportDocumentsLoadingSignal.set(true);
    this.reportDocumentsErrorSignal.set(null);
    forkJoin({
        documents: this.fleetApi.getVehicleDocuments(),
        types: this.fleetApi.getDocumentTypes(),
    })
      .pipe(retry(2))
      .subscribe({
          next: ({ documents, types }) => {
            this.expiringDocumentsSignal.set(
              documents
                .filter((document) => document.recalculateStatus() === DocumentStatus.EXPIRING)
                .map((document) => ({
                    id: document.id,
                    vehicleId: document.vehicleId,
                    documentTypeId: document.documentTypeId,
                    number: document.number,
                    expirationDate: document.expirationDate,
                })),
            );
            this.documentTypeNamesSignal.set(new Map(types.map((type) => [type.id, type.name])));
            this.reportDocumentsLoadingSignal.set(false);
            },
          error: () => {
            this.reportDocumentsErrorSignal.set('fleet.report.errors.documentsFailed');
            this.reportDocumentsLoadingSignal.set(false);
            },
      });
  };

  /**
   * Loads the inspections performed on a vehicle, newest first.
   * @param vehicleId - Identifier of the vehicle.
   * @param period - Local days that narrow the inspections by the time they started. All of them
   * when it is not given.
   *
   * @remarks
   * A new request for the same vehicle cancels the previous one, so only the last period applied
   * updates the history.
   */
  loadVehicleInspections = (
    vehicleId: string,
    period: InspectionPeriod = NO_INSPECTION_PERIOD,
  ): void => {
    this.inspectionsRequests.get(vehicleId)?.unsubscribe();
    this.inspectionsLoadingSignal.set(true);
    this.inspectionsErrorSignal.set(null);

    const request = this.fleetApi
      .getVehicleInspections(vehicleId, inspectionRangeOf(period))
      .pipe(retry(2))
      .subscribe({
        next: (summaries) => {
          const newestFirst = [...summaries].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
          this.vehicleInspectionsSignal.update((current) => ({
            ...current,
            [vehicleId]: newestFirst,
          }));
          this.inspectionsLoadingSignal.set(false);
        },
        error: () => {
          this.inspectionsErrorSignal.set('fleet.errors.inspectionsFailed');
          this.inspectionsLoadingSignal.set(false);
        },
      });
    this.inspectionsRequests.set(vehicleId, request);
  };

  /** Request of the inspection detail that is still on its way. */
  private inspectionDetailRequest?: Subscription;

  /**
   * Loads an inspection of the history with its results, observations and photos.
   * @param inspectionId - Identifier of the inspection.
   *
   * @remarks
   * A new request cancels the previous one, so a late answer for an inspection that is no longer
   * open never replaces the one being shown.
   */
  loadInspectionDetail = (inspectionId: string): void => {
    this.inspectionDetailRequest?.unsubscribe();
    this.inspectionDetailSignal.set(null);
    this.inspectionDetailLoadingSignal.set(true);
    this.inspectionDetailErrorSignal.set(null);

    this.inspectionDetailRequest = this.fleetApi
      .getInspectionDetail(inspectionId)
      .pipe(retry(2))
      .subscribe({
        next: (inspection) => {
          this.inspectionDetailSignal.set(inspection);
          this.inspectionDetailLoadingSignal.set(false);
        },
        error: () => {
          this.inspectionDetailErrorSignal.set('fleet.errors.inspectionDetailFailed');
          this.inspectionDetailLoadingSignal.set(false);
        },
      });
  };

  /**
   * Loads the status that the evaluation of each inspection of a vehicle gave to it.
   * @param vehicleId - Identifier of the vehicle.
   *
   * @remarks
   * The inspection history stays useful without these results, so a failure is not published.
   */
  loadVehicleEvaluations = (vehicleId: string): void => {
    this.fleetApi.getVehicleEvaluations(vehicleId).subscribe({
      next: (evaluations) =>
        this.inspectionEvaluationsSignal.update((current) => ({
          ...current,
          ...Object.fromEntries(
            evaluations.map((evaluation) => [evaluation.inspectionId, evaluation.status]),
          ),
        })),
      error: () => undefined,
    });
  };

  /** Number of the latest incident history request of each vehicle. */
  private readonly incidentsRequests = new Map<string, number>();

  /**
   * Loads the incidents reported for a vehicle, from the latest report to the oldest (US31).
   * @param vehicleId - Identifier of the vehicle.
   *
   * @remarks
   * Only the answer to the latest request of the vehicle updates its history, so a late answer
   * never replaces a newer one.
   */
  loadVehicleIncidents = (vehicleId: string): void => {
    const requestNumber = (this.incidentsRequests.get(vehicleId) ?? 0) + 1;
    this.incidentsRequests.set(vehicleId, requestNumber);
    const isLatest = () => this.incidentsRequests.get(vehicleId) === requestNumber;
    this.incidentsErrorsSignal.update((current) => {
      const { [vehicleId]: _cleared, ...others } = current;
      return others;
    });

    this.fleetApi
      .getVehicleIncidents(vehicleId)
      .pipe(retry(2))
      .subscribe({
        next: (summaries) => {
          if (!isLatest()) return;
          this.vehicleIncidentsSignal.update((current) => ({ ...current, [vehicleId]: summaries }));
        },
        error: () => {
          if (!isLatest()) return;
          this.incidentsErrorsSignal.update((current) => ({
            ...current,
            [vehicleId]: 'fleet.errors.incidentsFailed',
          }));
        },
      });
  };

  /** Number of the latest status history request of each vehicle. */
  private readonly statusChangesRequests = new Map<string, number>();

  /**
   * Loads the changes of the operational status of a vehicle, most recent first (US37).
   * @param vehicleId - Identifier of the vehicle.
   *
   * @remarks
   * Only the answer to the latest request of the vehicle updates its history, so a late answer
   * never replaces a newer one.
   */
  loadVehicleStatusChanges = (vehicleId: string): void => {
    const requestNumber = (this.statusChangesRequests.get(vehicleId) ?? 0) + 1;
    this.statusChangesRequests.set(vehicleId, requestNumber);
    const isLatest = () => this.statusChangesRequests.get(vehicleId) === requestNumber;
    this.statusChangesErrorsSignal.update((current) => {
      const { [vehicleId]: _cleared, ...others } = current;
      return others;
    });

    this.fleetApi
      .getVehicleStatusChanges(vehicleId)
      .pipe(retry(2))
      .subscribe({
        next: (changes) => {
          if (!isLatest()) return;
          this.vehicleStatusChangesSignal.update((current) => ({
            ...current,
            [vehicleId]: changes,
          }));
        },
        error: () => {
          if (!isLatest()) return;
          this.statusChangesErrorsSignal.update((current) => ({
            ...current,
            [vehicleId]: 'fleet.errors.statusChangesFailed',
          }));
        },
      });
  };

  /**
   * Forgets the outcome of the previous action, e.g. when a form is opened again.
   */
  clearActionError = (): void => this.actionErrorSignal.set(null);

  /**
   * Registers a vehicle in a fleet (US12).
   *
   * @param command - Description of the vehicle.
   * @param done - Called with the registered vehicle once it has been saved.
   */
  registerVehicle = (command: RegisterVehicleCommand, done?: (vehicle: Vehicle) => void): void => {
    if (this.savingSignal()) return;

    const details = command.details;
    if (!details.isValid()) {
      this.reject('fleet.errors.invalidVehicle');
      return;
    }
    if (!this.fleetsById().has(details.fleetId)) {
      this.reject('fleet.errors.fleetNotFound');
      return;
    }
    if (this.isPlateTaken(details.plate)) {
      this.reject('fleet.errors.plateTaken');
      return;
    }

    const vehicle = Vehicle.register({
      id: crypto.randomUUID(),
      details,
      now: new Date().toISOString(),
    });

    this.execute(this.fleetApi.createVehicle(vehicle), 'fleet.errors.saveFailed', (created) => {
      this.vehiclesSignal.update((vehicles) => [...vehicles, created]);
      this.notifier.success('fleet.notifications.vehicleRegistered', { plate: created.plate });
      done?.(created);
    });
  };

  /**
   * Updates the data of an existing vehicle (US15). Its operational condition is never touched.
   *
   * @param command - Identifier of the vehicle and its new description.
   * @param done - Called with the updated vehicle once it has been saved.
   */
  updateVehicle = (command: UpdateVehicleCommand, done?: (vehicle: Vehicle) => void): void => {
    if (this.savingSignal()) return;

    const existing = this.vehiclesById().get(command.vehicleId);
    if (!existing) {
      this.reject('fleet.errors.vehicleNotFound');
      return;
    }

    const details = command.details;
    if (!details.isValid()) {
      this.reject('fleet.errors.invalidVehicle');
      return;
    }
    if (this.isPlateTaken(details.plate, existing.id)) {
      this.reject('fleet.errors.plateTaken');
      return;
    }

    const vehicle = existing.withDetails(details, new Date().toISOString());

    this.execute(this.fleetApi.updateVehicle(vehicle), 'fleet.errors.saveFailed', (updated) => {
      this.vehiclesSignal.update((vehicles) =>
        vehicles.map((current) => (current.id === updated.id ? updated : current)),
      );
      this.notifier.success('fleet.notifications.vehicleUpdated', { plate: updated.plate });
      done?.(updated);
    });
  };

  /**
   * Removes a vehicle from the fleet.
   *
   * @param id - Identifier of the vehicle.
   * @param done - Called once the vehicle has been removed.
   */
  deleteVehicle = (id: string, done?: () => void): void => {
    if (this.savingSignal()) return;

    this.execute(this.fleetApi.deleteVehicle(id), 'fleet.errors.saveFailed', () => {
      this.vehiclesSignal.update((vehicles) => vehicles.filter((vehicle) => vehicle.id !== id));
      this.notifier.success('fleet.notifications.vehicleDeleted');
      done?.();
    });
  };

  /**
   * Registers the driving license of a user account as a driver of the company (US16).
   *
   * @param command - User account and license of the driver.
   * @param done - Called with the registered driver once it has been saved.
   */
  registerDriver = (command: RegisterDriverCommand, done?: (driver: Driver) => void): void => {
    if (this.savingSignal()) return;

    const validLicenseNumber =
      command.licenseNumber.length > 0 && command.licenseNumber.length <= LICENSE_NUMBER_MAX_LENGTH;
    const validExpiration = /^\d{4}-\d{2}-\d{2}$/.test(command.licenseExpirationDate);
    if (!USER_ID_PATTERN.test(command.userId) || !validLicenseNumber || !validExpiration) {
      this.reject('fleet.errors.invalidDriver');
      return;
    }
    if (this.drivers().some((driver) => driver.userId === command.userId)) {
      this.reject('fleet.errors.driverAlreadyRegistered');
      return;
    }

    this.execute(
      this.fleetApi.registerDriver(command),
      (error) => this.driverFailureKey(error),
      (created) => {
        this.driversSignal.update((drivers) => [...drivers, created]);
        this.notifier.success('fleet.notifications.driverRegistered', {
          license: created.licenseNumber,
        });
        done?.(created);
      },
    );
  };

  /**
   * Assigns a vehicle to a driver (US16), provided {@link VehicleAssignmentPolicy} allows it.
   *
   * @param command - Vehicle and driver to assign.
   * @param done - Called with the new assignment once it has been saved.
   */
  assignVehicle = (
    command: AssignVehicleCommand,
    done?: (assignment: VehicleAssignment) => void,
  ): void => {
    if (this.savingSignal()) return;

    const now = new Date();
    const violation = VehicleAssignmentPolicy.check({
      vehicle: this.vehiclesById().get(command.vehicleId),
      driver: this.driversById().get(command.driverId),
      assignments: this.vehicleAssignments(),
      date: now,
    });
    if (violation) {
      this.reject(`fleet.errors.assignment.${violation}`);
      return;
    }

    this.execute(
      this.fleetApi.assignVehicle(command),
      (error) => this.assignmentFailureKey(error),
      (created) => {
        this.vehicleAssignmentsSignal.update((assignments) => [...assignments, created]);
        this.notifier.success('fleet.notifications.vehicleAssigned');
        done?.(created);
      },
    );
  };

  /**
   * Ends an active assignment today. The assignment stays in the history of the vehicle.
   *
   * @param command - Assignment to end.
   */
  endAssignment = (command: EndVehicleAssignmentCommand): void => {
    if (this.savingSignal()) return;

    const now = new Date();
    const existing = this.vehicleAssignments().find(
      (assignment) => assignment.id === command.assignmentId,
    );
    if (!existing) {
      this.reject('fleet.errors.assignmentNotFound');
      return;
    }
    if (!existing.isActiveOn(now)) {
      this.reject('fleet.errors.assignmentNotActive');
      return;
    }

    this.execute(
      this.fleetApi.closeVehicleAssignment(existing.id),
      (error) => this.assignmentFailureKey(error),
      (updated) => {
        this.vehicleAssignmentsSignal.update((assignments) =>
          assignments.map((current) => (current.id === updated.id ? updated : current)),
        );
        this.notifier.success('fleet.notifications.assignmentEnded');
      },
    );
  };

  /**
   * Explains a refused driver registration. A 409 means the account is already a driver and a 422
   * that the account does not exist.
   */
  private driverFailureKey = (error: unknown): string => {
    switch (this.statusOf(error)) {
      case 400:
        return 'fleet.errors.invalidDriver';
      case 403:
        return 'fleet.errors.notAllowed';
      case 409:
        return 'fleet.errors.driverAlreadyRegistered';
      case 422:
        return 'fleet.errors.driverUserNotFound';
      default:
        return 'fleet.errors.saveFailed';
    }
  };

  /**
   * Explains a refused assignment or closing. The rules were already checked against the loaded
   * data, so a 404, 409 or 422 means the data changed in the meantime: it is loaded again.
   */
  private assignmentFailureKey = (error: unknown): string => {
    switch (this.statusOf(error)) {
      case 403:
        return 'fleet.errors.notAllowed';
      case 404:
      case 409:
      case 422:
        this.load();
        return 'fleet.errors.assignmentOutdated';
      default:
        return 'fleet.errors.saveFailed';
    }
  };

  private statusOf = (error: unknown): number | null =>
    error instanceof FleetRequestError ? error.status : null;

  private isPlateTaken = (plate: string, exceptVehicleId?: string): boolean =>
    this.vehicles().some((vehicle) => vehicle.id !== exceptVehicleId && vehicle.hasPlate(plate));

  private reject = (errorKey: string): void => {
    this.actionErrorSignal.set(errorKey);
  };

  /**
   * Runs a write request keeping `saving` and `actionError` up to date.
   *
   * @remarks
   * Writes are not retried: repeating a POST could register the same vehicle twice.
   */
  private execute = <T>(
    request: Observable<T>,
    failureKey: string | ((error: unknown) => string),
    onSuccess: (result: T) => void,
  ): void => {
    this.savingSignal.set(true);
    this.actionErrorSignal.set(null);

    request.subscribe({
      next: (result) => {
        this.savingSignal.set(false);
        onSuccess(result);
      },
      error: (error: unknown) => {
        this.actionErrorSignal.set(
          typeof failureKey === 'function' ? failureKey(error) : failureKey,
        );
        this.savingSignal.set(false);
      },
    });
  };
}
