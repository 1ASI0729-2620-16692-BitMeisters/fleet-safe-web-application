/**
 * Part of an incident resource that Fleet Management needs for a vehicle's incident history.
 */
export interface VehicleIncidentResource {
  id: string;
  vehicleId: string;
  description: string;
  severity: string;
  status: string;
  reportedAt: string;
  resolutionType: string | null;
  resolvedAt: string | null;
  correctiveActions?: unknown[];
  repairs?: unknown[];
}

export interface VehicleIncidentsResponse {
  incidents: VehicleIncidentResource[];
}
