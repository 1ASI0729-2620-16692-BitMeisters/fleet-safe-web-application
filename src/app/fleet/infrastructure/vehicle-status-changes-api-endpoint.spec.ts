import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { VehicleStatusChange } from '../domain/model/vehicle-status-change.entity';
import { VehicleStatusChangesApiEndpoint } from './vehicle-status-changes-api-endpoint';
import { VehicleStatusChangeResource } from './vehicle-status-changes-response';

describe('VehicleStatusChangesApiEndpoint', () => {
  let endpoint: VehicleStatusChangesApiEndpoint;
  let http: HttpTestingController;

  function resource(authorizationId: string, changedAt: string): VehicleStatusChangeResource {
    return {
      authorizationId,
      inspectionId: 'inspection-1',
      origin: 'INSPECTION',
      previousStatus: null,
      status: 'ENABLED',
      reason: null,
      changedAt,
    };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    endpoint = new VehicleStatusChangesApiEndpoint(TestBed.inject(HttpClient));
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('asks for the status changes of the vehicle', () => {
    endpoint.getByVehicleId('vehicle-1').subscribe();

    const request = http.expectOne((req) => req.url.endsWith('/status-changes'));
    expect(request.request.params.get('vehicleId')).toBe('vehicle-1');
    request.flush([]);
  });

  it('lists the most recent change first', () => {
    let history: VehicleStatusChange[] = [];
    endpoint.getByVehicleId('vehicle-1').subscribe((changes) => (history = changes));

    http
      .expectOne((req) => req.url.endsWith('/status-changes'))
      .flush([resource('old', '2026-11-01T10:00:00Z'), resource('new', '2026-12-01T10:00:00Z')]);

    expect(history.map((change) => change.id)).toEqual(['new', 'old']);
  });
});
