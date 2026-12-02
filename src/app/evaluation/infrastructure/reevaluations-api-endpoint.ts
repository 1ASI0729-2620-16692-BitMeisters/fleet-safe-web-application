import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { OperationalAuthorization } from '../domain/model/operational-authorization.entity';
import { ReevaluateVehicleCommand } from '../domain/model/reevaluate-vehicle.command';
import { OperationalAuthorizationAssembler } from './operational-authorization-assembler';
import { OperationalAuthorizationResource } from './operational-authorizations-response';

const reevaluationsApiEndpointUrl = `${environment.backendApiBaseUrl}${environment.backendReevaluationsEndpointPath}`;

/**
 * Reevaluates a vehicle after a corrective action. The HTTP error reaches the caller untouched,
 * because the backend explains in `detail`, in the language of the request, why it refused.
 */
export class ReevaluationsApiEndpoint {
  private readonly assembler = new OperationalAuthorizationAssembler();

  constructor(private readonly http: HttpClient) {}

  create(command: ReevaluateVehicleCommand): Observable<OperationalAuthorization> {
    return this.http
      .post<OperationalAuthorizationResource>(reevaluationsApiEndpointUrl, command)
      .pipe(map((resource) => this.assembler.toEntityFromResource(resource)));
  }
}
