import { VehicleStatus } from '../domain/model/vehicle-status.enum';
import { VehicleEvaluationAssembler } from './vehicle-evaluation-assembler';

describe('VehicleEvaluationAssembler', () => {
  const assembler = new VehicleEvaluationAssembler();

  it('links the evaluation to the inspection it judged', () => {
    const evaluation = assembler.toEntityFromResource({
      evaluationId: 'evaluation-1',
      inspectionId: 'inspection-1',
      status: 'OBSERVED',
      evaluatedAt: '2026-03-01T13:10:00Z',
    });

    expect(evaluation.id).toBe('evaluation-1');
    expect(evaluation.inspectionId).toBe('inspection-1');
    expect(evaluation.status).toBe(VehicleStatus.OBSERVED);
    expect(evaluation.evaluatedAt).toBe('2026-03-01T13:10:00Z');
  });

  it('turns a list of resources into evaluations', () => {
    const evaluations = assembler.toEntitiesFromResources([
      {
        evaluationId: 'e1',
        inspectionId: 'i1',
        status: 'ENABLED',
        evaluatedAt: '2026-03-01T10:00:00Z',
      },
      {
        evaluationId: 'e2',
        inspectionId: 'i2',
        status: 'NOT_ENABLED',
        evaluatedAt: '2026-03-02T10:00:00Z',
      },
    ]);

    expect(evaluations.map((evaluation) => evaluation.status)).toEqual([
      VehicleStatus.ENABLED,
      VehicleStatus.NOT_ENABLED,
    ]);
  });
});
