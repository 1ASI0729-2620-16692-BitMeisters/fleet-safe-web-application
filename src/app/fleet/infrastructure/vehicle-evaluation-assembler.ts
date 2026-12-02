import { VehicleEvaluation } from '../domain/model/vehicle-evaluation.entity';
import { VehicleStatus } from '../domain/model/vehicle-status.enum';
import { VehicleEvaluationResource } from './vehicle-evaluations-response';

export class VehicleEvaluationAssembler {
  toEntityFromResource(resource: VehicleEvaluationResource): VehicleEvaluation {
    return new VehicleEvaluation({
      id: resource.evaluationId,
      inspectionId: resource.inspectionId,
      status: resource.status as VehicleStatus,
      evaluatedAt: resource.evaluatedAt,
    });
  }

  toEntitiesFromResources(resources: VehicleEvaluationResource[]): VehicleEvaluation[] {
    return resources.map((resource) => this.toEntityFromResource(resource));
  }
}
