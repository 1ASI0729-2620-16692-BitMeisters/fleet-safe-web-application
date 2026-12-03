import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { BaseApi } from '../../shared/infrastructure/base-api';
import { InspectionApi } from '../../inspection/infrastructure/inspection-api';
import { Inspection } from '../../inspection/domain/model/inspection.entity';

import { Company } from '../domain/model/company.entity';
import { Fleet } from '../domain/model/fleet.entity';
import { Vehicle } from '../domain/model/vehicle.entity';
import { Driver } from '../domain/model/driver.entity';
import { AssignVehicleCommand } from '../domain/model/assign-vehicle.command';
import { RegisterDriverCommand } from '../domain/model/register-driver.command';
import { VehicleAssignment } from '../domain/model/vehicle-assignment.entity';
import { InspectionRange } from '../domain/model/inspection-period';
import { VehicleDocumentationApi } from '../../vehicle-documentation/infrastructure/vehicle-documentation-api';
import { VehicleDocument } from '../../vehicle-documentation/domain/model/vehicle-document.entity';
import { DocumentType } from '../../vehicle-documentation/domain/model/document-type.entity';
import { VehicleEvaluation } from '../domain/model/vehicle-evaluation.entity';
import { VehicleIncidentSummary } from '../domain/model/vehicle-incident-summary.entity';
import { VehicleStatusChange } from '../domain/model/vehicle-status-change.entity';
import { VehicleInspectionSummary } from '../domain/model/vehicle-inspection-summary.entity';

import { CompaniesApiEndpoint } from './companies-api-endpoint';
import { FleetsApiEndpoint } from './fleets-api-endpoint';
import { VehiclesApiEndpoint } from './vehicles-api-endpoint';
import { DriversApiEndpoint } from './drivers-api-endpoint';
import { VehicleAssignmentsApiEndpoint } from './vehicle-assignments-api-endpoint';
import { VehicleEvaluationsApiEndpoint } from './vehicle-evaluations-api-endpoint';
import { VehicleIncidentsApiEndpoint } from './vehicle-incidents-api-endpoint';
import { VehicleStatusChangesApiEndpoint } from './vehicle-status-changes-api-endpoint';
import { VehicleInspectionsApiEndpoint } from './vehicle-inspections-api-endpoint';

@Injectable({
  providedIn: 'root',
})
export class FleetApi extends BaseApi {
  private readonly http = inject(HttpClient);
  private readonly inspectionApi = inject(InspectionApi);
  private readonly documentationApi = inject(VehicleDocumentationApi);

  private readonly companiesEndpoint = new CompaniesApiEndpoint(this.http);
  private readonly fleetsEndpoint = new FleetsApiEndpoint(this.http);
  private readonly vehiclesEndpoint = new VehiclesApiEndpoint(this.http);
  private readonly driversEndpoint = new DriversApiEndpoint(this.http);
  private readonly assignmentsEndpoint = new VehicleAssignmentsApiEndpoint(this.http);
  private readonly vehicleInspectionsEndpoint = new VehicleInspectionsApiEndpoint(this.http);
  private readonly vehicleEvaluationsEndpoint = new VehicleEvaluationsApiEndpoint(this.http);
  private readonly vehicleIncidentsEndpoint = new VehicleIncidentsApiEndpoint(this.http);
  private readonly vehicleStatusChangesEndpoint = new VehicleStatusChangesApiEndpoint(this.http);

  getVehicleDocuments(): Observable<VehicleDocument[]> {
    return this.documentationApi.getVehicleDocuments();
  }

  /** Document types, read from Vehicle Documentation (US36). */
  getDocumentTypes(): Observable<DocumentType[]> {
    return this.documentationApi.getDocumentTypes();
  }

  getCompanies(): Observable<Company[]> {
    return this.companiesEndpoint.getMine();
  }

  getFleets(): Observable<Fleet[]> {
    return this.fleetsEndpoint.getAll();
  }

  getVehicles(): Observable<Vehicle[]> {
    return this.vehiclesEndpoint.getAll();
  }

  getVehicle(id: string): Observable<Vehicle> {
    return this.vehiclesEndpoint.getById(id);
  }

  createVehicle(vehicle: Vehicle): Observable<Vehicle> {
    return this.vehiclesEndpoint.create(vehicle);
  }

  updateVehicle(vehicle: Vehicle): Observable<Vehicle> {
    return this.vehiclesEndpoint.update(vehicle, vehicle.id);
  }

  getDrivers(): Observable<Driver[]> {
    return this.driversEndpoint.getAll();
  }

  registerDriver(command: RegisterDriverCommand): Observable<Driver> {
    return this.driversEndpoint.register(command);
  }

  getVehicleAssignments(): Observable<VehicleAssignment[]> {
    return this.assignmentsEndpoint.getAll();
  }

  assignVehicle(command: AssignVehicleCommand): Observable<VehicleAssignment> {
    return this.assignmentsEndpoint.assign(command);
  }

  closeVehicleAssignment(assignmentId: string): Observable<VehicleAssignment> {
    return this.assignmentsEndpoint.close(assignmentId);
  }

  getVehicleInspections(
    vehicleId: string,
    range: InspectionRange = {},
  ): Observable<VehicleInspectionSummary[]> {
    return this.vehicleInspectionsEndpoint.getByVehicleId(vehicleId, range);
  }

  /**
   * Gets an inspection with every result, observation and photo it has.
   *
   * @remarks
   * The record is read from the Pre-Operational Inspection context; Fleet Management only shows it.
   */
  getInspectionDetail(inspectionId: string): Observable<Inspection> {
    return this.inspectionApi.getInspection(inspectionId);
  }

  getVehicleEvaluations(vehicleId: string): Observable<VehicleEvaluation[]> {
    return this.vehicleEvaluationsEndpoint.getByVehicleId(vehicleId);
  }

  getVehicleIncidents(vehicleId: string): Observable<VehicleIncidentSummary[]> {
    return this.vehicleIncidentsEndpoint.getByVehicleId(vehicleId);
  }

  getVehicleStatusChanges(vehicleId: string): Observable<VehicleStatusChange[]> {
    return this.vehicleStatusChangesEndpoint.getByVehicleId(vehicleId);
  }

  deleteVehicle(id: string): Observable<void> {
    return this.vehiclesEndpoint.delete(id);
  }
}
