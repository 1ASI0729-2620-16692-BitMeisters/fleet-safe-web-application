/**
 * Captures why a supervisor lets a vehicle that is not enabled operate again.
 */
export interface LiftBlockCommand {
  vehicleId: string;
  reason: string;
}
