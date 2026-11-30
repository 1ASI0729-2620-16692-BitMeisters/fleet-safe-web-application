import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Plan } from '../domain/model/plan.entity';
import { PlanAssembler } from './plan-assembler';
import { PlanResource } from './plans-response';

const plansApiEndpointUrl = `${environment.backendApiBaseUrl}${environment.backendPlansEndpointPath}`;

/**
 * Encapsulates the HTTP operations on the catalog of plans.
 */
export class PlansApiEndpoint {
  constructor(
    private http: HttpClient,
    private assembler: PlanAssembler,
  ) {}

  getAll = (): Observable<Plan[]> =>
    this.http
      .get<PlanResource[]>(plansApiEndpointUrl)
      .pipe(map((resources) => resources.map((resource) => this.assembler.toEntityFromResource(resource))));
}
