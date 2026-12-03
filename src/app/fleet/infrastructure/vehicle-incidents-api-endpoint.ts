import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ErrorHandlingEnabledBaseType } from '../../shared/infrastructure/error-handling-enabled-base-type';
import { VehicleIncidentSummary } from '../domain/model/vehicle-incident-summary.entity';
import { VehicleIncidentSummaryAssembler } from './vehicle-incident-summary-assembler';
import { VehicleIncidentResource, VehicleIncidentsResponse } from './vehicle-incidents-response';

const incidentsApiEndpointUrl = `${environment.backendApiBaseUrl}${environment.backendIncidentsEndpointPath}`;

/**
 * Reads the incidents of the Incident Management context to show a vehicle's incident history.
 *
 * @remarks
 * Fleet Management only consumes this resource; it never writes it.
 */
export class VehicleIncidentsApiEndpoint extends ErrorHandlingEnabledBaseType {
  private readonly assembler = new VehicleIncidentSummaryAssembler();

  constructor(private http: HttpClient) {
    super();
  }

  /**
   * Gets the incidents reported for a vehicle, from the latest report to the oldest one.
   *
   * @param vehicleId - Identifier of the vehicle.
   */
  getByVehicleId(vehicleId: string): Observable<VehicleIncidentSummary[]> {
    const params = new HttpParams().set('vehicleId', vehicleId);

    return this.http
      .get<VehicleIncidentsResponse | VehicleIncidentResource[]>(incidentsApiEndpointUrl, {
        params,
      })
      .pipe(
        map((response) => this.assembler.toEntitiesFromResponse(response)),
        // The filter and the order are repeated on the client so the history is right even if the
        // server ignores the query parameter or returns another order.
        map((summaries) =>
          summaries
            .filter((summary) => summary.vehicleId === vehicleId)
            .sort((a, b) => Date.parse(b.reportedAt) - Date.parse(a.reportedAt)),
        ),
        catchError(this.handleError('Failed to fetch the incidents of the vehicle')),
      );
  }
}
