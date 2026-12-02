/**
 * Period of local calendar days that narrows the inspection history of a vehicle.
 *
 * @remarks
 * Days are written as `yyyy-MM-dd` in the time zone of the user and both are included. An empty
 * day leaves that end of the period open.
 */
export interface InspectionPeriod {
  readonly from: string;
  readonly to: string;
}

/**
 * Moments, in ISO 8601, that the Pre-Operational Inspection context compares with the start of
 * each inspection. A missing moment leaves that end open.
 */
export interface InspectionRange {
  readonly from?: string;
  readonly to?: string;
}

/** Period that keeps every inspection. */
export const NO_INSPECTION_PERIOD: InspectionPeriod = { from: '', to: '' };

/**
 * Answers whether the period narrows the inspections at all.
 * @param period - Period to check.
 */
export function hasInspectionPeriod(period: InspectionPeriod): boolean {
  return period.from !== '' || period.to !== '';
}

/**
 * Answers whether the period does not start after it ends.
 * @param period - Period to check.
 */
export function isInspectionPeriodValid(period: InspectionPeriod): boolean {
  return period.from === '' || period.to === '' || period.from <= period.to;
}

/**
 * Turns the local days of a period into the moments the server compares: from the first
 * millisecond of the first day to the last millisecond of the last day.
 * @param period - Period to convert.
 */
export function inspectionRangeOf(period: InspectionPeriod): InspectionRange {
  return {
    ...(period.from && { from: new Date(`${period.from}T00:00:00`).toISOString() }),
    ...(period.to && { to: new Date(`${period.to}T23:59:59.999`).toISOString() }),
  };
}
