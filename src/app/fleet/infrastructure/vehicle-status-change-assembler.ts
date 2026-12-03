import { StatusChangeOrigin } from '../domain/model/status-change-origin.enum';
import { VehicleStatusChange } from '../domain/model/vehicle-status-change.entity';
import { VehicleStatus } from '../domain/model/vehicle-status.enum';
import { VehicleStatusChangeResource } from './vehicle-status-changes-response';

export class VehicleStatusChangeAssembler {
  toEntityFromResource(resource: VehicleStatusChangeResource): VehicleStatusChange {
    return new VehicleStatusChange({
      id: resource.authorizationId,
      inspectionId: resource.inspectionId ?? null,
      origin: resource.origin as StatusChangeOrigin,
      previousStatus: (resource.previousStatus as VehicleStatus | null) ?? null,
      status: resource.status as VehicleStatus,
      reason: resource.reason ?? null,
      changedAt: resource.changedAt,
    });
  }

  toEntitiesFromResources(resources: VehicleStatusChangeResource[]): VehicleStatusChange[] {
    return resources.map((resource) => this.toEntityFromResource(resource));
  }
}
