import { BaseAssembler } from '../../shared/infrastructure/base-assembler';
import { VehicleInspectionSummary } from '../domain/model/vehicle-inspection-summary.entity';
import {
  VehicleInspectionResource,
  VehicleInspectionsResponse,
} from './vehicle-inspections-response';

export class VehicleInspectionSummaryAssembler implements BaseAssembler<
  VehicleInspectionSummary,
  VehicleInspectionResource,
  VehicleInspectionsResponse
> {
  toEntityFromResource(resource: VehicleInspectionResource): VehicleInspectionSummary {
    return new VehicleInspectionSummary({
      id: resource.id,
      vehicleId: resource.vehicleId,
      driverId: resource.driverId,
      status: resource.status,
      odometer: resource.odometer,
      startedAt: resource.startedAt,
      okCount: resource.okCount ?? 0,
      observedCount: resource.observedCount ?? 0,
      failedCount: resource.failedCount ?? 0,
    });
  }

  toResourceFromEntity(entity: VehicleInspectionSummary): VehicleInspectionResource {
    return {
      id: entity.id,
      vehicleId: entity.vehicleId,
      driverId: entity.driverId,
      status: entity.status,
      odometer: entity.odometer,
      startedAt: entity.startedAt,
      okCount: entity.okCount,
      observedCount: entity.observedCount,
      failedCount: entity.failedCount,
    };
  }

  toEntitiesFromResponse(response: VehicleInspectionsResponse): VehicleInspectionSummary[] {
    return response.inspections.map((resource) => this.toEntityFromResource(resource));
  }
}
