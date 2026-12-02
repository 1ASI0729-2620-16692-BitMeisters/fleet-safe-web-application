import { CorrectiveAction } from './corrective-action.entity';
import { Incident } from './incident.entity';
import { IncidentOrigin } from './incident-origin.enum';
import { IncidentSeverity } from './incident-severity.enum';
import { IncidentStatus } from './incident-status.enum';
import { RepairStatus } from './repair-status.enum';
import { Repair } from './repair.entity';

const correctiveAction = new CorrectiveAction({
  id: 'action-1',
  incidentId: 'incident-1',
  description: 'Brake pads replaced',
  performedBy: 'user-1',
  performedAt: '2026-12-01T10:00:00Z',
  evidenceUrl: null,
});

const repair = (status: RepairStatus) =>
  new Repair({
    id: 'repair-1',
    incidentId: 'incident-1',
    workshop: 'Taller Central',
    cost: 450,
    startedAt: '2026-12-01T08:00:00Z',
    finishedAt: status === RepairStatus.COMPLETED ? '2026-12-01T12:00:00Z' : null,
    status,
  });

const incident = (props: { correctiveActions?: CorrectiveAction[]; repairs?: Repair[] }) =>
  new Incident({
    id: 'incident-1',
    vehicleId: 'vehicle-1',
    incidentTypeId: 'type-1',
    origin: IncidentOrigin.OPERATION,
    description: 'Brakes failing',
    severity: IncidentSeverity.HIGH,
    status: IncidentStatus.IN_REVIEW,
    reportedBy: 'user-1',
    reportedAt: '2026-11-30T09:00:00Z',
    ...props,
  });

describe('Incident', () => {
  describe('hasCompletedCorrection', () => {
    it('is false while the incident has no corrective action and no completed repair', () => {
      expect(incident({}).hasCompletedCorrection()).toBe(false);
    });

    it('is false while the only repair is scheduled or in progress', () => {
      expect(incident({ repairs: [repair(RepairStatus.SCHEDULED)] }).hasCompletedCorrection()).toBe(
        false,
      );
      expect(
        incident({ repairs: [repair(RepairStatus.IN_PROGRESS)] }).hasCompletedCorrection(),
      ).toBe(false);
    });

    it('is true once a corrective action is registered', () => {
      expect(incident({ correctiveActions: [correctiveAction] }).hasCompletedCorrection()).toBe(
        true,
      );
    });

    it('is true once a repair is completed', () => {
      expect(incident({ repairs: [repair(RepairStatus.COMPLETED)] }).hasCompletedCorrection()).toBe(
        true,
      );
    });
  });
});
