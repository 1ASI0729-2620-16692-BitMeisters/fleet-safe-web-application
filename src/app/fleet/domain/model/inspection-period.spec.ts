import {
  hasInspectionPeriod,
  isInspectionPeriodValid,
  inspectionRangeOf,
  NO_INSPECTION_PERIOD,
} from './inspection-period';

describe('inspection period', () => {
  it('keeps every inspection when no day is chosen', () => {
    expect(hasInspectionPeriod(NO_INSPECTION_PERIOD)).toBe(false);
    expect(inspectionRangeOf(NO_INSPECTION_PERIOD)).toEqual({});
  });

  it('narrows the inspections when at least one day is chosen', () => {
    expect(hasInspectionPeriod({ from: '2026-03-01', to: '' })).toBe(true);
    expect(hasInspectionPeriod({ from: '', to: '2026-03-31' })).toBe(true);
  });

  it('accepts a period whose first day is not after its last day', () => {
    expect(isInspectionPeriodValid({ from: '2026-03-01', to: '2026-03-31' })).toBe(true);
    expect(isInspectionPeriodValid({ from: '2026-03-10', to: '2026-03-10' })).toBe(true);
    expect(isInspectionPeriodValid({ from: '2026-03-10', to: '' })).toBe(true);
    expect(isInspectionPeriodValid(NO_INSPECTION_PERIOD)).toBe(true);
  });

  it('rejects a period that ends before it starts', () => {
    expect(isInspectionPeriodValid({ from: '2026-03-31', to: '2026-03-01' })).toBe(false);
  });

  it('starts the range at the first moment of the first local day', () => {
    const range = inspectionRangeOf({ from: '2026-03-01', to: '' });
    const from = new Date(range.from as string);

    expect(range.to).toBeUndefined();
    expect([from.getFullYear(), from.getMonth(), from.getDate()]).toEqual([2026, 2, 1]);
    expect([from.getHours(), from.getMinutes(), from.getSeconds()]).toEqual([0, 0, 0]);
  });

  it('ends the range at the last moment of the last local day', () => {
    const range = inspectionRangeOf({ from: '', to: '2026-03-31' });
    const to = new Date(range.to as string);

    expect(range.from).toBeUndefined();
    expect([to.getFullYear(), to.getMonth(), to.getDate()]).toEqual([2026, 2, 31]);
    expect([to.getHours(), to.getMinutes(), to.getSeconds(), to.getMilliseconds()]).toEqual([
      23, 59, 59, 999,
    ]);
  });
});
