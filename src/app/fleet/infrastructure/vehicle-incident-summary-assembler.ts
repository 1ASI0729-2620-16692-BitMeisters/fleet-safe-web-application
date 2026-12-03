import { VehicleIncidentSummary } from '../domain/model/vehicle-incident-summary.entity';
import { VehicleIncidentResource, VehicleIncidentsResponse } from './vehicle-incidents-response';

export class VehicleIncidentSummaryAssembler {
  toEntityFromResource(resource: VehicleIncidentResource): VehicleIncidentSummary {
    return new VehicleIncidentSummary({
      id: resource.id,
      vehicleId: resource.vehicleId,
      description: resource.description,
      severity: resource.severity,
      status: resource.status,
      reportedAt: resource.reportedAt,
      resolutionType: resource.resolutionType ?? null,
      resolvedAt: resource.resolvedAt ?? null,
      correctiveActionCount: resource.correctiveActions?.length ?? 0,
      repairCount: resource.repairs?.length ?? 0,
    });
  }

  toEntitiesFromResponse(
    response: VehicleIncidentsResponse | VehicleIncidentResource[],
  ): VehicleIncidentSummary[] {
    const resources = Array.isArray(response) ? response : (response.incidents ?? []);
    return resources.map((resource) => this.toEntityFromResource(resource));
  }
}
