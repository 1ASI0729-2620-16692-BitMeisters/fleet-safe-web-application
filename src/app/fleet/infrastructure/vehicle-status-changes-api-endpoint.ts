import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ErrorHandlingEnabledBaseType } from '../../shared/infrastructure/error-handling-enabled-base-type';
import { VehicleStatusChange } from '../domain/model/vehicle-status-change.entity';
import { VehicleStatusChangeAssembler } from './vehicle-status-change-assembler';
import { VehicleStatusChangeResource } from './vehicle-status-changes-response';

const statusChangesApiEndpointUrl = `${environment.backendApiBaseUrl}${environment.backendStatusChangesEndpointPath}`;

/**
 * Reads the status changes of the Evaluation context to show the status history of a vehicle.
 *
 * @remarks
 * Fleet Management only consumes this resource; it never writes it.
 */
export class VehicleStatusChangesApiEndpoint extends ErrorHandlingEnabledBaseType {
  private readonly assembler = new VehicleStatusChangeAssembler();

  constructor(private http: HttpClient) {
    super();
  }

  /**
   * Gets the changes of the operational status of a vehicle, most recent first.
   *
   * @param vehicleId - Identifier of the vehicle.
   */
  getByVehicleId(vehicleId: string): Observable<VehicleStatusChange[]> {
    const params = new HttpParams().set('vehicleId', vehicleId);

    return this.http
      .get<VehicleStatusChangeResource[]>(statusChangesApiEndpointUrl, { params })
      .pipe(
        map((resources) => this.assembler.toEntitiesFromResources(resources)),
        // The order is repeated on the client so the history reads right even if the server returns
        // another order.
        map((changes) =>
          [...changes].sort((a, b) => Date.parse(b.changedAt) - Date.parse(a.changedAt)),
        ),
        catchError(this.handleError('Failed to fetch the status history of the vehicle')),
      );
  }
}
