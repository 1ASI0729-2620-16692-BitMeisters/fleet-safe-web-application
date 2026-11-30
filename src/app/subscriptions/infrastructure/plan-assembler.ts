import { PlanCode } from '../domain/model/plan-code.enum';
import { Plan } from '../domain/model/plan.entity';
import { PlanResource } from './plans-response';

/**
 * Maps plan resources to domain entities.
 */
export class PlanAssembler {
  toEntityFromResource = (resource: PlanResource): Plan =>
    new Plan({
      code: resource.code as PlanCode,
      monthlyPricePerVehicle: resource.monthlyPricePerVehicle,
      currency: resource.currency,
      maxVehicles: resource.maxVehicles,
      selfService: resource.selfService,
      features: resource.features ?? [],
    });
}
