/**
 * Part of an evaluation resource that Fleet Management needs for a vehicle's inspection history.
 */
export interface VehicleEvaluationResource {
  evaluationId: string;
  inspectionId: string;
  status: string;
  evaluatedAt: string;
}
