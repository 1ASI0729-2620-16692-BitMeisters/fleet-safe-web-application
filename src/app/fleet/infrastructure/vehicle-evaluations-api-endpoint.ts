import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ErrorHandlingEnabledBaseType } from '../../shared/infrastructure/error-handling-enabled-base-type';
import { VehicleEvaluation } from '../domain/model/vehicle-evaluation.entity';
import { VehicleEvaluationAssembler } from './vehicle-evaluation-assembler';
import { VehicleEvaluationResource } from './vehicle-evaluations-response';

const evaluationsApiEndpointUrl = `${environment.backendApiBaseUrl}${environment.backendEvaluationsEndpointPath}`;

/**
 * Reads the evaluations of the Evaluation context to show the result of each inspection of a vehicle.
 *
 * @remarks
 * Fleet Management only consumes this resource; it never writes it.
 */
export class VehicleEvaluationsApiEndpoint extends ErrorHandlingEnabledBaseType {
  private readonly assembler = new VehicleEvaluationAssembler();

  constructor(private http: HttpClient) {
    super();
  }

  /**
   * Gets the status that the evaluation of each inspection of a vehicle gave to it.
   *
   * @param vehicleId - Identifier of the vehicle.
   */
  getByVehicleId(vehicleId: string): Observable<VehicleEvaluation[]> {
    const params = new HttpParams().set('vehicleId', vehicleId);

    return this.http.get<VehicleEvaluationResource[]>(evaluationsApiEndpointUrl, { params }).pipe(
      map((resources) => this.assembler.toEntitiesFromResources(resources)),
      catchError(this.handleError('Failed to fetch the evaluations of the vehicle')),
    );
  }
}
