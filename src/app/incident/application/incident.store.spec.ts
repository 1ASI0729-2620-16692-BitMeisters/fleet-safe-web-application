import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Incident } from '../domain/model/incident.entity';
import { IncidentOrigin } from '../domain/model/incident-origin.enum';
import { IncidentSeverity } from '../domain/model/incident-severity.enum';
import { IncidentStatus } from '../domain/model/incident-status.enum';
import { ResolveIncidentCommand } from '../domain/model/resolve-incident.command';
import { IncidentApi } from '../infrastructure/incident-api';
import { IncidentRequestError, failWithDetail } from '../infrastructure/incident-request-error';
import { IncidentStore } from './incident.store';

const incident = (status: IncidentStatus) =>
  new Incident({
    id: 'incident-1',
    vehicleId: 'vehicle-1',
    incidentTypeId: 'type-1',
    origin: IncidentOrigin.OPERATION,
    description: 'Brakes failing',
    severity: IncidentSeverity.HIGH,
    status,
    reportedBy: 'user-1',
    reportedAt: '2026-11-30T09:00:00Z',
  });

const refused = (status: number, detail: string | null) =>
  throwError(() => new IncidentRequestError(status, detail, `operation: ${status}`));

describe('IncidentStore status changes', () => {
  const api = {
    getIncidents: vi.fn(),
    getIncident: vi.fn(),
    getIncidentTypes: vi.fn(),
    getVehicles: vi.fn(),
    updateIncidentStatus: vi.fn(),
    resolveIncident: vi.fn(),
  };
  const resolution = new ResolveIncidentCommand({
    incidentId: 'incident-1',
    resolutionType: 'REPAIRED',
    resolvedAt: '2026-12-02T10:00:00Z',
  });

  function createStore(): IncidentStore {
    TestBed.configureTestingModule({ providers: [{ provide: IncidentApi, useValue: api }] });
    return TestBed.inject(IncidentStore);
  }

  beforeEach(() => {
    vi.resetAllMocks();
    api.getIncidents.mockReturnValue(of([incident(IncidentStatus.REGISTERED)]));
    api.getIncidentTypes.mockReturnValue(of([]));
    api.getVehicles.mockReturnValue(of([]));
  });

  it('shows the new status without loading the page again when the incident moves to review', async () => {
    api.updateIncidentStatus.mockReturnValue(of(incident(IncidentStatus.IN_REVIEW)));
    const store = createStore();

    const done = await store.updateIncidentStatus('incident-1');

    expect(done).toBe(true);
    expect(store.getIncidentById('incident-1')()?.status).toBe(IncidentStatus.IN_REVIEW);
    expect(store.error()).toBeNull();
  });

  it('shows the message of the backend and loads the incident again when the change is not allowed', async () => {
    const detail = 'El cambio de estado de la incidencia no está permitido.';
    api.updateIncidentStatus.mockReturnValue(refused(409, detail));
    api.getIncident.mockReturnValue(of(incident(IncidentStatus.IN_REVIEW)));
    const store = createStore();

    const done = await store.updateIncidentStatus('incident-1');

    expect(done).toBe(false);
    expect(store.error()).toBe(detail);
    expect(api.getIncident).toHaveBeenCalledWith('incident-1');
    expect(store.getIncidentById('incident-1')()?.status).toBe(IncidentStatus.IN_REVIEW);
  });

  it('explains that the role is not allowed when the backend answers 403', async () => {
    api.updateIncidentStatus.mockReturnValue(refused(403, null));
    const store = createStore();

    await store.updateIncidentStatus('incident-1');

    expect(store.error()).toBe('incident.error.notAllowed');
    expect(api.getIncident).not.toHaveBeenCalled();
  });

  it('shows the message of the backend when resolving is not allowed', async () => {
    const detail = 'La incidencia debe estar en revisión para resolverla.';
    api.resolveIncident.mockReturnValue(refused(409, detail));
    api.getIncident.mockReturnValue(of(incident(IncidentStatus.REGISTERED)));
    const store = createStore();

    const done = await store.resolveIncident(resolution);

    expect(done).toBe(false);
    expect(store.error()).toBe(detail);
    expect(api.getIncident).toHaveBeenCalledWith('incident-1');
  });

  it('shows the resolved incident after resolving it', async () => {
    api.resolveIncident.mockReturnValue(of(incident(IncidentStatus.RESOLVED)));
    api.getIncident.mockReturnValue(of(incident(IncidentStatus.RESOLVED)));
    const store = createStore();

    const done = await store.resolveIncident(resolution);

    expect(done).toBe(true);
    expect(store.getIncidentById('incident-1')()?.status).toBe(IncidentStatus.RESOLVED);
  });

  it('falls back to a generic message when the backend gives no reason', async () => {
    api.updateIncidentStatus.mockReturnValue(refused(500, null));
    const store = createStore();

    await store.updateIncidentStatus('incident-1');

    expect(store.error()).toBe('incident.error.loadFailed');
  });

  it('keeps the status and the detail of the refusal in the error', async () => {
    const error = await new Promise<unknown>((resolve) =>
      failWithDetail('operation')(
        new HttpErrorResponse({ status: 409, error: { detail: 'x' } }),
      ).subscribe({
        error: resolve,
      }),
    );

    expect(error).toBeInstanceOf(IncidentRequestError);
    expect((error as IncidentRequestError).status).toBe(409);
    expect((error as IncidentRequestError).detail).toBe('x');
  });
});
