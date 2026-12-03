import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { VehicleInspectionSummary } from '../domain/model/vehicle-inspection-summary.entity';
import { VehicleInspectionsApiEndpoint } from './vehicle-inspections-api-endpoint';
import { VehicleInspectionResource } from './vehicle-inspections-response';

describe('VehicleInspectionsApiEndpoint', () => {
  let endpoint: VehicleInspectionsApiEndpoint;
  let http: HttpTestingController;

  function resource(id: string, vehicleId: string, startedAt: string): VehicleInspectionResource {
    return {
      id,
      vehicleId,
      driverId: 'driver-1',
      status: 'COMPLETED',
      odometer: 1000,
      startedAt,
      okCount: 8,
      observedCount: 1,
      failedCount: 0,
    };
  }

  function load(
    range: { from?: string; to?: string },
    body: VehicleInspectionResource[],
  ): string[] {
    let ids: string[] = [];
    endpoint
      .getByVehicleId('vehicle-1', range)
      .subscribe((summaries: VehicleInspectionSummary[]) => {
        ids = summaries.map((summary) => summary.id);
      });
    http.expectOne((request) => request.url.length > 0).flush(body);
    return ids;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    endpoint = new VehicleInspectionsApiEndpoint(TestBed.inject(HttpClient));
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const body = [
    resource('before', 'vehicle-1', '2026-02-28T23:59:59Z'),
    resource('first', 'vehicle-1', '2026-03-01T00:00:00Z'),
    resource('inside', 'vehicle-1', '2026-03-15T12:00:00Z'),
    resource('last', 'vehicle-1', '2026-03-31T23:59:59Z'),
    resource('after', 'vehicle-1', '2026-04-01T00:00:00Z'),
    resource('other', 'vehicle-2', '2026-03-15T12:00:00Z'),
  ];

  it('keeps the inspections that started inside the range, both bounds included', () => {
    const ids = load({ from: '2026-03-01T00:00:00Z', to: '2026-03-31T23:59:59Z' }, body);

    expect(ids).toEqual(['first', 'inside', 'last']);
  });

  it('compares instants, not text, when the server writes another offset', () => {
    const ids = load({ from: '2026-03-01T00:00:00Z' }, [
      resource('same-instant', 'vehicle-1', '2026-02-28T19:00:00-05:00'),
    ]);

    expect(ids).toEqual(['same-instant']);
  });

  it('leaves an end open when the range does not give it', () => {
    const ids = load({ from: '2026-03-31T23:59:59Z' }, body);

    expect(ids).toEqual(['last', 'after']);
  });

  it('keeps only the inspections of the vehicle when there is no range', () => {
    const ids = load({}, body);

    expect(ids).toEqual(['before', 'first', 'inside', 'last', 'after']);
  });
});
