import { FleetReport } from './fleet-report';
import { VehicleStatus } from './vehicle-status.enum';
import { VehicleType } from './vehicle-type.enum';
import { Vehicle } from './vehicle.entity';

const vehicle = (id: string, plate: string, fleetId: string, currentStatus: VehicleStatus) =>
  new Vehicle({
    id,
    fleetId,
    plate,
    brand: 'Volvo',
    model: 'FH',
    year: 2024,
    type: VehicleType.LARGE,
    capacity: 20,
    currentStatus,
  });

const vehicles = [
  vehicle('v1', 'ABC-123', 'fleet-1', VehicleStatus.ENABLED),
  vehicle('v2', 'XYZ-456', 'fleet-1', VehicleStatus.NOT_ENABLED),
  vehicle('v3', 'DEF-789', 'fleet-2', VehicleStatus.NOT_ENABLED),
  vehicle('v4', 'GHI-012', 'fleet-2', VehicleStatus.OBSERVED),
];

const documents = [
  {
    id: 'd1',
    vehicleId: 'v3',
    documentTypeId: 't1',
    number: 'SOAT-2',
    expirationDate: '2026-12-20',
  },
  {
    id: 'd2',
    vehicleId: 'v2',
    documentTypeId: 't2',
    number: 'CITV-1',
    expirationDate: '2026-12-10',
  },
  {
    id: 'd3',
    vehicleId: 'v1',
    documentTypeId: 't1',
    number: 'SOAT-1',
    expirationDate: '2026-12-10',
  },
];

const documentTypeNames = new Map([
  ['t1', 'SOAT'],
  ['t2', 'CITV'],
]);

const report = (fleetId: string | null) =>
  FleetReport.of({ fleetId, vehicles, documents, documentTypeNames, today: '2026-12-02' });

describe('FleetReport', () => {
  it('counts the vehicles of every fleet by status', () => {
    const all = report(null);

    expect(all.totalVehicles).toBe(4);
    expect(all.totals).toEqual({
      [VehicleStatus.ENABLED]: 1,
      [VehicleStatus.OBSERVED]: 1,
      [VehicleStatus.NOT_ENABLED]: 2,
    });
  });

  it('counts only the vehicles of the chosen fleet', () => {
    const fleet = report('fleet-2');

    expect(fleet.totalVehicles).toBe(2);
    expect(fleet.totals[VehicleStatus.NOT_ENABLED]).toBe(1);
    expect(fleet.totals[VehicleStatus.ENABLED]).toBe(0);
  });

  it('lists the vehicles that are not enabled by plate', () => {
    expect(report(null).notEnabledVehicles.map((item) => item.plate)).toEqual([
      'DEF-789',
      'XYZ-456',
    ]);
    expect(report('fleet-1').notEnabledVehicles.map((item) => item.plate)).toEqual(['XYZ-456']);
  });

  it('lists the documents that expire soonest first, with their type, plate and days left', () => {
    const [first, second, third] = report(null).expiringDocuments;

    expect([first.number, second.number, third.number]).toEqual(['SOAT-1', 'CITV-1', 'SOAT-2']);
    expect(first).toMatchObject({ plate: 'ABC-123', documentTypeName: 'SOAT', daysLeft: 8 });
    expect(third.daysLeft).toBe(18);
  });

  it('lists only the documents of the vehicles of the chosen fleet', () => {
    expect(report('fleet-2').expiringDocuments.map((item) => item.number)).toEqual(['SOAT-2']);
  });

  it('is empty for a fleet without vehicles', () => {
    const empty = report('fleet-3');

    expect(empty.totalVehicles).toBe(0);
    expect(empty.notEnabledVehicles).toEqual([]);
    expect(empty.expiringDocuments).toEqual([]);
  });
});
