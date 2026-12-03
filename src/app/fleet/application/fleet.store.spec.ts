import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { Inspection } from '../../inspection/domain/model/inspection.entity';
import { Notifier } from '../../shared/application/notifier';
import { VehicleEvaluation } from '../domain/model/vehicle-evaluation.entity';
import { VehicleInspectionSummary } from '../domain/model/vehicle-inspection-summary.entity';
import { VehicleStatus } from '../domain/model/vehicle-status.enum';
import { FleetApi } from '../infrastructure/fleet-api';
import { FleetStore } from './fleet.store';
import { DocumentType } from '../../vehicle-documentation/domain/model/document-type.entity';
import {
  VehicleDocument,
  localDate,
} from '../../vehicle-documentation/domain/model/vehicle-document.entity';

describe('FleetStore refresh', () => {
  const api = {
    getCompanies: vi.fn(),
    getFleets: vi.fn(),
    getVehicles: vi.fn(),
    getDrivers: vi.fn(),
    getVehicleAssignments: vi.fn(),
  };

  function createStore(): FleetStore {
    TestBed.configureTestingModule({
      providers: [
        { provide: FleetApi, useValue: api },
        { provide: Notifier, useValue: {} },
      ],
    });
    return TestBed.inject(FleetStore);
  }

  beforeEach(() => {
    vi.resetAllMocks();
    for (const request of Object.values(api)) request.mockReturnValue(of([]));
  });

  it('loads the data again once the previous load has finished', () => {
    const store = createStore();

    store.refresh();

    expect(api.getVehicles).toHaveBeenCalledTimes(2);
  });

  it('does not request the data twice while it is on its way', () => {
    api.getVehicles.mockReturnValue(new Subject());
    const store = createStore();

    store.refresh();

    expect(api.getVehicles).toHaveBeenCalledTimes(1);
  });
});

describe('FleetStore inspection history', () => {
  const api = {
    getCompanies: vi.fn(),
    getFleets: vi.fn(),
    getVehicles: vi.fn(),
    getDrivers: vi.fn(),
    getVehicleAssignments: vi.fn(),
    getVehicleInspections: vi.fn(),
    getVehicleEvaluations: vi.fn(),
    getInspectionDetail: vi.fn(),
  };

  function createStore(): FleetStore {
    TestBed.configureTestingModule({
      providers: [
        { provide: FleetApi, useValue: api },
        { provide: Notifier, useValue: {} },
      ],
    });
    return TestBed.inject(FleetStore);
  }

  function summary(id: string, startedAt: string): VehicleInspectionSummary {
    return new VehicleInspectionSummary({
      id,
      vehicleId: 'vehicle-1',
      driverId: 'driver-1',
      status: 'COMPLETED',
      odometer: 1000,
      startedAt,
      okCount: 8,
      observedCount: 1,
      failedCount: 0,
    });
  }

  function evaluation(inspectionId: string, status: VehicleStatus): VehicleEvaluation {
    return new VehicleEvaluation({
      id: `evaluation-of-${inspectionId}`,
      inspectionId,
      status,
      evaluatedAt: '2026-03-01T10:00:00Z',
    });
  }

  beforeEach(() => {
    vi.resetAllMocks();
    for (const request of [
      api.getCompanies,
      api.getFleets,
      api.getVehicles,
      api.getDrivers,
      api.getVehicleAssignments,
    ]) {
      request.mockReturnValue(of([]));
    }
  });

  it('lists the inspections of a vehicle with the newest first', () => {
    api.getVehicleInspections.mockReturnValue(
      of([summary('old', '2026-03-01T10:00:00Z'), summary('new', '2026-03-05T10:00:00Z')]),
    );
    const store = createStore();

    store.loadVehicleInspections('vehicle-1');

    expect(store.vehicleInspections()['vehicle-1'].map((item) => item.id)).toEqual(['new', 'old']);
    expect(store.inspectionsError()).toBeNull();
  });

  it('asks for every inspection when no period is given', () => {
    api.getVehicleInspections.mockReturnValue(of([]));
    const store = createStore();

    store.loadVehicleInspections('vehicle-1');

    expect(api.getVehicleInspections).toHaveBeenCalledWith('vehicle-1', {});
  });

  it('asks for the moments that cover the chosen days', () => {
    api.getVehicleInspections.mockReturnValue(of([]));
    const store = createStore();

    store.loadVehicleInspections('vehicle-1', { from: '2026-03-01', to: '2026-03-31' });

    const range = api.getVehicleInspections.mock.calls[0][1];
    expect(new Date(range.from).getDate()).toBe(1);
    expect(new Date(range.to).getDate()).toBe(31);
  });

  it('publishes a message when the history cannot be loaded', () => {
    api.getVehicleInspections.mockReturnValue(throwError(() => new Error('offline')));
    const store = createStore();

    store.loadVehicleInspections('vehicle-1');

    expect(store.inspectionsError()).toBe('fleet.errors.inspectionsFailed');
    expect(store.inspectionsLoading()).toBe(false);
  });

  it('remembers the status of each evaluated inspection', () => {
    api.getVehicleEvaluations.mockReturnValue(
      of([
        evaluation('inspection-1', VehicleStatus.ENABLED),
        evaluation('inspection-2', VehicleStatus.NOT_ENABLED),
      ]),
    );
    const store = createStore();

    store.loadVehicleEvaluations('vehicle-1');

    expect(store.inspectionEvaluations()).toEqual({
      'inspection-1': VehicleStatus.ENABLED,
      'inspection-2': VehicleStatus.NOT_ENABLED,
    });
  });

  it('keeps the history usable when the evaluations cannot be loaded', () => {
    api.getVehicleEvaluations.mockReturnValue(throwError(() => new Error('offline')));
    const store = createStore();

    store.loadVehicleEvaluations('vehicle-1');

    expect(store.inspectionEvaluations()).toEqual({});
    expect(store.inspectionsError()).toBeNull();
  });

  it('opens an inspection of the history', () => {
    const inspection = { id: 'inspection-1' } as Inspection;
    api.getInspectionDetail.mockReturnValue(of(inspection));
    const store = createStore();

    store.loadInspectionDetail('inspection-1');

    expect(store.inspectionDetail()).toBe(inspection);
    expect(store.inspectionDetailError()).toBeNull();
    expect(store.inspectionDetailLoading()).toBe(false);
  });

  it('publishes a message when the inspection cannot be opened', () => {
    api.getInspectionDetail.mockReturnValue(throwError(() => new Error('offline')));
    const store = createStore();

    store.loadInspectionDetail('inspection-1');

    expect(store.inspectionDetail()).toBeNull();
    expect(store.inspectionDetailError()).toBe('fleet.errors.inspectionDetailFailed');
  });

  it('keeps the period applied last when an earlier search answers later', () => {
    const older = new Subject<VehicleInspectionSummary[]>();
    const newer = new Subject<VehicleInspectionSummary[]>();
    api.getVehicleInspections.mockReturnValueOnce(older).mockReturnValueOnce(newer);
    const store = createStore();

    store.loadVehicleInspections('vehicle-1', { from: '2026-02-01', to: '2026-02-28' });
    store.loadVehicleInspections('vehicle-1', { from: '2026-03-01', to: '2026-03-31' });
    newer.next([summary('march', '2026-03-05T10:00:00Z')]);
    older.next([summary('february', '2026-02-05T10:00:00Z')]);
    older.error(new Error('offline'));

    expect(store.vehicleInspections()['vehicle-1'].map((item) => item.id)).toEqual(['march']);
    expect(store.inspectionsError()).toBeNull();
    expect(store.inspectionsLoading()).toBe(false);
  });

  it('ignores a late answer for an inspection that is no longer open', () => {
    const first = new Subject<Inspection>();
    const second = new Subject<Inspection>();
    api.getInspectionDetail.mockReturnValueOnce(first).mockReturnValueOnce(second);
    const store = createStore();
    const current = { id: 'inspection-2' } as Inspection;

    store.loadInspectionDetail('inspection-1');
    store.loadInspectionDetail('inspection-2');
    second.next(current);
    first.next({ id: 'inspection-1' } as Inspection);
    first.error(new Error('offline'));

    expect(store.inspectionDetail()).toBe(current);
    expect(store.inspectionDetailError()).toBeNull();
    expect(store.inspectionDetailLoading()).toBe(false);
  });
});
describe('FleetStore report documents', () => {
  const api = {
    getCompanies: vi.fn(),
      getFleets: vi.fn(),
      getVehicles: vi.fn(),
      getDrivers: vi.fn(),
      getVehicleAssignments: vi.fn(),
      getVehicleDocuments: vi.fn(),
      getDocumentTypes: vi.fn(),
  };
  const inDays = (days: number) => localDate(new Date(Date.now() + days * 86_400_000));
  const document = (id: string, expirationDate: string) =>
    new VehicleDocument({
        id,
        vehicleId: 'vehicle-1',
        documentTypeId: 'type-1',
        number: `DOC-${id}`,
        issueDate: '2025-01-01',
        expirationDate,
        fileUrl: '',
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
    });
  const soat = new DocumentType({
      id: 'type-1',
      code: 'SOAT',
      name: 'SOAT',
      description: '',
      isRequired: true,
      isActive: true,
  });
  function createStore(): FleetStore {
    TestBed.configureTestingModule({
        providers: [
          { provide: FleetApi, useValue: api },
          { provide: Notifier, useValue: {} },
        ],
    });
    return TestBed.inject(FleetStore);
  }
  beforeEach(() => {
    vi.resetAllMocks();
    for (const request of [
      api.getCompanies,
      api.getFleets,
      api.getVehicles,
      api.getDrivers,
      api.getVehicleAssignments,
    ]) {
      request.mockReturnValue(of([]));
    }
    api.getDocumentTypes.mockReturnValue(of([soat]));
  });
  it('keeps only the documents that are about to expire, with the name of their type', () => {
    api.getVehicleDocuments.mockReturnValue(
      of([document('valid', inDays(200)), document('soon', inDays(10)), document('expired', inDays(-5))]),
    );
    const store = createStore();

    store.loadReportDocuments();

    expect(store.expiringDocuments().map((item) => item.id)).toEqual(['soon']);
    expect(store.documentTypeNames().get('type-1')).toBe('SOAT');
    expect(store.reportDocumentsError()).toBeNull();
    expect(store.reportDocumentsLoading()).toBe(false);
  });
  it('reports that the documents could not be loaded without affecting the rest of the data', () => {
    api.getVehicleDocuments.mockReturnValue(throwError(() => new Error('boom')));
    const store = createStore();

    store.loadReportDocuments();

    expect(store.reportDocumentsError()).toBe('fleet.report.errors.documentsFailed');
    expect(store.error()).toBeNull();
    expect(store.reportDocumentsLoading()).toBe(false);
  });
});
