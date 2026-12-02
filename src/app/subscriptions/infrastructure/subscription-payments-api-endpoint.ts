import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateSubscriptionPaymentCommand } from '../domain/model/create-subscription-payment.command';
import { SubscriptionPayment } from '../domain/model/subscription-payment.entity';
import { SubscriptionPaymentAssembler } from './subscription-payment-assembler';
import { SubscriptionPaymentResource } from './subscription-payments-response';

const subscriptionPaymentsApiEndpointUrl = `${environment.backendApiBaseUrl}${environment.backendSubscriptionPaymentsEndpointPath}`;

/**
 * Encapsulates the HTTP operations on the payments of the paid plans.
 */
export class SubscriptionPaymentsApiEndpoint {
  constructor(
    private http: HttpClient,
    private assembler: SubscriptionPaymentAssembler,
  ) {}

  create = (command: CreateSubscriptionPaymentCommand): Observable<SubscriptionPayment> =>
    this.http
      .post<SubscriptionPaymentResource>(subscriptionPaymentsApiEndpointUrl, this.assembler.toRequestFromCommand(command))
      .pipe(map((resource) => this.assembler.toEntityFromResource(resource)));
}
