/**
 * Status change resource of the Evaluation context, as Fleet Management reads it for a vehicle's
 * status history.
 */
export interface VehicleStatusChangeResource {
  authorizationId: string;
  inspectionId: string | null;
  origin: string;
  previousStatus: string | null;
  status: string;
  reason: string | null;
  changedAt: string;
}
