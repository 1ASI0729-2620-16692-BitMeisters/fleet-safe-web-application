/**
 * Resource describing a plan returned by the plans endpoint.
 */
export interface PlanResource {
  code: string;
  monthlyPricePerVehicle: number | null;
  currency: string;
  maxVehicles: number | null;
  selfService: boolean;
  features: string[];
}
