import { PlanCode } from './plan-code.enum';
import { Plan } from './plan.entity';

describe('Plan', () => {
  const premium = new Plan({
    code: PlanCode.PREMIUM,
    monthlyPricePerVehicle: 15,
    currency: 'PEN',
    maxVehicles: 50,
    selfService: true,
    features: [],
  });

  const enterprise = new Plan({
    code: PlanCode.ENTERPRISE,
    monthlyPricePerVehicle: null,
    currency: 'PEN',
    maxVehicles: null,
    selfService: false,
    features: [],
  });

  it('costs its price per vehicle times the vehicles', () => {
    expect(premium.monthlyTotalFor(15)).toBe(225);
  });

  it('covers up to its vehicle limit', () => {
    expect(premium.covers(50)).toBe(true);
    expect(premium.covers(51)).toBe(false);
  });

  it('has no price nor limit when it is agreed with sales', () => {
    expect(enterprise.monthlyTotalFor(200)).toBeNull();
    expect(enterprise.covers(200)).toBe(true);
  });
});
