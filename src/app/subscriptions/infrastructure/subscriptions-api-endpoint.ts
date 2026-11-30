import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SubscribeCommand } from '../domain/model/subscribe.command';
import { Subscription } from '../domain/model/subscription.entity';
import { SubscriptionAssembler } from './subscription-assembler';
import { SubscriptionResource, UpdateSubscriptionRequest } from './subscriptions-response';

const subscriptionsApiEndpointUrl = `${environment.backendApiBaseUrl}${environment.backendSubscriptionsEndpointPath}`;

/**
 * Encapsulates the HTTP operations on the subscription of the company.
 */
export class SubscriptionsApiEndpoint {
  constructor(
    private http: HttpClient,
    private assembler: SubscriptionAssembler,
  ) {}

  /**
   * Gets the active subscription of the company, or null when it has none (the backend answers 404).
   */
  getCurrent = (): Observable<Subscription | null> =>
    this.http.get<SubscriptionResource>(`${subscriptionsApiEndpointUrl}/current`).pipe(
      map((resource) => this.assembler.toEntityFromResource(resource)),
      catchError((error: HttpErrorResponse) => (error.status === 404 ? of(null) : throwError(() => error))),
    );

  subscribe = (command: SubscribeCommand): Observable<Subscription> =>
    this.http
      .post<SubscriptionResource>(subscriptionsApiEndpointUrl, this.assembler.toRequestFromCommand(command))
      .pipe(map((resource) => this.assembler.toEntityFromResource(resource)));

  cancel = (id: string): Observable<Subscription> => {
    const request: UpdateSubscriptionRequest = { status: 'CANCELLED' };
    return this.http
      .patch<SubscriptionResource>(`${subscriptionsApiEndpointUrl}/${id}`, request)
      .pipe(map((resource) => this.assembler.toEntityFromResource(resource)));
  };
}
