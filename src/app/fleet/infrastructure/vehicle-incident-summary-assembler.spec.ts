import { VehicleIncidentSummaryAssembler } from './vehicle-incident-summary-assembler';
import { VehicleIncidentResource } from './vehicle-incidents-response';

describe('VehicleIncidentSummaryAssembler', () => {
  const assembler = new VehicleIncidentSummaryAssembler();

  const resource: VehicleIncidentResource = {
    id: 'incident-1',
    vehicleId: 'vehicle-1',
    description: 'The brakes make noise.',
    severity: 'HIGH',
    status: 'RESOLVED',
    reportedAt: '2026-11-20T13:00:00Z',
    resolutionType: 'Brake pads replaced',
    resolvedAt: '2026-11-22T10:00:00Z',
    correctiveActions: [{}, {}],
    repairs: [{}],
  };

  it('keeps what the history shows of an incident', () => {
    const summary = assembler.toEntityFromResource(resource);

    expect(summary.id).toBe('incident-1');
    expect(summary.severity).toBe('HIGH');
    expect(summary.status).toBe('RESOLVED');
    expect(summary.resolutionType).toBe('Brake pads replaced');
    expect(summary.isResolved).toBe(true);
  });

  it('counts the corrective actions and the repairs of an incident', () => {
    const summary = assembler.toEntityFromResource(resource);

    expect([summary.correctiveActionCount, summary.repairCount]).toEqual([2, 1]);
  });

  it('counts zero follow-up when the server does not send it', () => {
    const { correctiveActions, repairs, ...withoutFollowUp } = resource;
    void correctiveActions;
    void repairs;

    const summary = assembler.toEntityFromResource({
      ...withoutFollowUp,
      status: 'REGISTERED',
      resolutionType: null,
      resolvedAt: null,
    });

    expect([summary.correctiveActionCount, summary.repairCount]).toEqual([0, 0]);
    expect(summary.isResolved).toBe(false);
  });

  it('reads the incidents of a response and of a plain list', () => {
    expect(assembler.toEntitiesFromResponse({ incidents: [resource] })).toHaveLength(1);
    expect(
      assembler.toEntitiesFromResponse([resource, { ...resource, id: 'incident-2' }]),
    ).toHaveLength(2);
  });
});
