import { StatusChangeOrigin } from '../domain/model/status-change-origin.enum';
import { VehicleStatus } from '../domain/model/vehicle-status.enum';
import { VehicleStatusChangeAssembler } from './vehicle-status-change-assembler';

describe('VehicleStatusChangeAssembler', () => {
  const assembler = new VehicleStatusChangeAssembler();

  it('keeps what changed the status and its reason', () => {
    const change = assembler.toEntityFromResource({
      authorizationId: 'authorization-2',
      inspectionId: 'inspection-1',
      origin: 'BLOCK_LIFT',
      previousStatus: 'NOT_ENABLED',
      status: 'ENABLED',
      reason: 'Urgent delivery',
      changedAt: '2026-12-01T10:00:00Z',
    });

    expect(change.id).toBe('authorization-2');
    expect(change.origin).toBe(StatusChangeOrigin.BLOCK_LIFT);
    expect(change.previousStatus).toBe(VehicleStatus.NOT_ENABLED);
    expect(change.status).toBe(VehicleStatus.ENABLED);
    expect(change.reason).toBe('Urgent delivery');
  });

  it('has no previous status for the first change of the vehicle', () => {
    const [change] = assembler.toEntitiesFromResources([
      {
        authorizationId: 'authorization-1',
        inspectionId: 'inspection-1',
        origin: 'INSPECTION',
        previousStatus: null,
        status: 'NOT_ENABLED',
        reason: null,
        changedAt: '2026-11-30T10:00:00Z',
      },
    ]);

    expect(change.previousStatus).toBeNull();
    expect(change.reason).toBeNull();
    expect(change.origin).toBe(StatusChangeOrigin.INSPECTION);
  });
});
