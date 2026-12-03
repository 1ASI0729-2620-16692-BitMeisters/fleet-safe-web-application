import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { IamStore } from '../../../../iam/application/iam.store';
import { IncidentStore } from '../../../application/incident.store';
import { Incident } from '../../../domain/model/incident.entity';
import { IncidentOrigin } from '../../../domain/model/incident-origin.enum';
import { IncidentSeverity } from '../../../domain/model/incident-severity.enum';
import { IncidentStatus } from '../../../domain/model/incident-status.enum';
import { IncidentDetail } from './incident-detail';

const incidentWith = (status: IncidentStatus) =>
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

function render(current: Incident, options: { manager?: boolean } = {}) {
  const incident = signal<Incident | undefined>(current);
  const store = {
    getIncidentById: () => incident,
    plateOf: () => 'ABC-123',
    error: signal<string | null>(null),
    loading: signal(false),
    updateIncidentStatus: vi.fn(),
    resolveIncident: vi.fn(),
  };
  TestBed.configureTestingModule({
    imports: [IncidentDetail],
    providers: [
      provideRouter([]),
      provideTranslateService(),
      { provide: ActivatedRoute, useValue: { snapshot: { params: { id: 'incident-1' } } } },
      { provide: IncidentStore, useValue: store },
      { provide: IamStore, useValue: { hasRole: () => options.manager ?? true } },
    ],
  });
  const fixture = TestBed.createComponent(IncidentDetail);
  fixture.detectChanges();
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  return { fixture, incident, store, text };
}

describe('IncidentDetail status actions', () => {
  it('offers only moving to review while the incident is registered', () => {
    const { text } = render(incidentWith(IncidentStatus.REGISTERED));

    expect(text()).toContain('incident.move-to-review');
    expect(text()).not.toContain('incident.resolve');
  });

  it('offers only resolving while the incident is in review', () => {
    const { text } = render(incidentWith(IncidentStatus.IN_REVIEW));

    expect(text()).not.toContain('incident.move-to-review');
    expect(text()).toContain('incident.resolve');
  });

  it('offers no status action once the incident is resolved or closed', () => {
    for (const status of [IncidentStatus.RESOLVED, IncidentStatus.CLOSED]) {
      TestBed.resetTestingModule();
      const { text } = render(incidentWith(status));

      expect(text()).not.toContain('incident.move-to-review');
      expect(text()).not.toContain('incident.resolve');
    }
  });

  it('offers no status action to a user who may not change the status', () => {
    const { text } = render(incidentWith(IncidentStatus.REGISTERED), { manager: false });

    expect(text()).not.toContain('incident.move-to-review');
  });

  it('changes the actions offered when the status of the incident changes', () => {
    const { fixture, incident, text } = render(incidentWith(IncidentStatus.REGISTERED));

    incident.set(incidentWith(IncidentStatus.IN_REVIEW));
    fixture.detectChanges();

    expect(text()).not.toContain('incident.move-to-review');
    expect(text()).toContain('incident.resolve');
  });
});
