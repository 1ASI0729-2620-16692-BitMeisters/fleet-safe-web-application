import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { BaseApiEndpoint } from '../../shared/infrastructure/base-api-endpoint';
import { InspectionRange } from '../domain/model/inspection-period';
import { VehicleInspectionSummary } from '../domain/model/vehicle-inspection-summary.entity';
import { VehicleInspectionSummaryAssembler } from './vehicle-inspection-summary-assembler';
import {
  VehicleInspectionResource,
  VehicleInspectionsResponse,
} from './vehicle-inspections-response';

/**
 * Reads the inspections of the Pre-Operational Inspection context to show a vehicle's history.
 *
 * @remarks
 * Fleet Management only consumes this resource; it never writes it.
 */
export class VehicleInspectionsApiEndpoint extends BaseApiEndpoint<
  VehicleInspectionSummary,
  VehicleInspectionResource,
  VehicleInspectionsResponse,
  VehicleInspectionSummaryAssembler
> {
  constructor(http: HttpClient) {
    super(
      http,
      `${environment.backendApiBaseUrl}${environment.backendInspectionsEndpointPath}`,
      new VehicleInspectionSummaryAssembler(),
    );
  }

  /**
   * Gets the inspections performed on a vehicle.
   *
   * @param vehicleId - Identifier of the vehicle.
   * @param range - Moments that narrow the inspections by the time they started, both included.
   */
  getByVehicleId(
    vehicleId: string,
    range: InspectionRange = {},
  ): Observable<VehicleInspectionSummary[]> {
    let params = new HttpParams().set('vehicleId', vehicleId);
    if (range.from) params = params.set('from', range.from);
    if (range.to) params = params.set('to', range.to);

    return this.http
      .get<VehicleInspectionsResponse | VehicleInspectionResource[]>(this.endpointUrl, { params })
      .pipe(
        map((response) =>
          Array.isArray(response)
            ? response.map((resource) => this.assembler.toEntityFromResource(resource))
            : this.assembler.toEntitiesFromResponse(response),
        ),
        // The filters are repeated on the client so the result is right even if the server
        // ignores the query parameters.
        map((summaries) =>
          summaries.filter(
            (summary) => summary.vehicleId === vehicleId && this.startsWithin(summary, range),
          ),
        ),
        catchError(this.handleError('Failed to fetch the vehicle inspections')),
      );
  }

  /**
   * Answers whether an inspection started inside the range, both ends included.
   * @param summary - Inspection to check.
   * @param range - Moments that narrow the inspections.
   */
  private startsWithin(summary: VehicleInspectionSummary, range: InspectionRange): boolean {
    const startedAt = Date.parse(summary.startedAt);
    if (range.from && startedAt < Date.parse(range.from)) return false;
    if (range.to && startedAt > Date.parse(range.to)) return false;
    return true;
  }
}
