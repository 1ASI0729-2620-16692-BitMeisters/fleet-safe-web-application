import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { LiftBlockCommand } from '../domain/model/lift-block.command';
import { OperationalAuthorization } from '../domain/model/operational-authorization.entity';
import { OperationalAuthorizationAssembler } from './operational-authorization-assembler';
import { OperationalAuthorizationResource } from './operational-authorizations-response';

const blockLiftsApiEndpointUrl = `${environment.backendApiBaseUrl}${environment.backendBlockLiftsEndpointPath}`;

/**
 * Lifts the block of a vehicle. The HTTP error reaches the caller untouched, because its
 * status tells whether the vehicle changed in the meantime.
 */
export class BlockLiftsApiEndpoint {
  private readonly assembler = new OperationalAuthorizationAssembler();

  constructor(private readonly http: HttpClient) {}

  create(command: LiftBlockCommand): Observable<OperationalAuthorization> {
    return this.http
      .post<OperationalAuthorizationResource>(blockLiftsApiEndpointUrl, command)
      .pipe(map((resource) => this.assembler.toEntityFromResource(resource)));
  }
}
