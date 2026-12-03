import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { VehicleIncidentSummary } from '../domain/model/vehicle-incident-summary.entity';
import { VehicleIncidentsApiEndpoint } from './vehicle-incidents-api-endpoint';
import { VehicleIncidentResource } from './vehicle-incidents-response';

describe('VehicleIncidentsApiEndpoint', () => {
  let endpoint: VehicleIncidentsApiEndpoint;
  let http: HttpTestingController;

  function resource(id: string, vehicleId: string, reportedAt: string): VehicleIncidentResource {
    return {
      id,
      vehicleId,
      description: 'The brakes make noise.',
      severity: 'LOW',
      status: 'REGISTERED',
      reportedAt,
      resolutionType: null,
      resolvedAt: null,
    };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    endpoint = new VehicleIncidentsApiEndpoint(TestBed.inject(HttpClient));
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('asks for the incidents of the vehicle', () => {
    endpoint.getByVehicleId('vehicle-1').subscribe();

    const request = http.expectOne((req) => req.url.endsWith('/incidents'));
    expect(request.request.params.get('vehicleId')).toBe('vehicle-1');
    request.flush({ incidents: [] });
  });

  it('keeps only the incidents of the vehicle, from the latest report', () => {
    let history: VehicleIncidentSummary[] = [];
    endpoint.getByVehicleId('vehicle-1').subscribe((summaries) => (history = summaries));

    http
      .expectOne((req) => req.url.endsWith('/incidents'))
      .flush({
        incidents: [
          resource('old', 'vehicle-1', '2026-11-01T10:00:00Z'),
          resource('other', 'vehicle-2', '2026-11-15T10:00:00Z'),
          resource('new', 'vehicle-1', '2026-12-01T10:00:00Z'),
        ],
      });

    expect(history.map((summary) => summary.id)).toEqual(['new', 'old']);
  });
});
