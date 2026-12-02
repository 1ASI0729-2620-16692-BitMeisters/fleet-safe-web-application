import { VehicleInspectionSummaryAssembler } from './vehicle-inspection-summary-assembler';
import { VehicleInspectionResource } from './vehicle-inspections-response';

describe('VehicleInspectionSummaryAssembler', () => {
  const assembler = new VehicleInspectionSummaryAssembler();

  const resource: VehicleInspectionResource = {
    id: 'inspection-1',
    vehicleId: 'vehicle-1',
    driverId: 'driver-1',
    status: 'COMPLETED',
    odometer: 12500,
    startedAt: '2026-03-01T13:00:00Z',
    okCount: 10,
    observedCount: 2,
    failedCount: 1,
  };

  it('keeps the item counts of the inspection', () => {
    const summary = assembler.toEntityFromResource(resource);

    expect(summary.okCount).toBe(10);
    expect(summary.observedCount).toBe(2);
    expect(summary.failedCount).toBe(1);
  });

  it('counts zero items when the server does not send the counts', () => {
    const { okCount, observedCount, failedCount, ...withoutCounts } = resource;
    void okCount;
    void observedCount;
    void failedCount;

    const summary = assembler.toEntityFromResource(withoutCounts as VehicleInspectionResource);

    expect([summary.okCount, summary.observedCount, summary.failedCount]).toEqual([0, 0, 0]);
  });

  it('turns every inspection of a response into a summary', () => {
    const summaries = assembler.toEntitiesFromResponse({
      inspections: [resource, { ...resource, id: 'inspection-2' }],
    });

    expect(summaries.map((summary) => summary.id)).toEqual(['inspection-1', 'inspection-2']);
  });

  it('writes the counts back into the resource', () => {
    const summary = assembler.toEntityFromResource(resource);

    expect(assembler.toResourceFromEntity(summary)).toEqual(resource);
  });
});
