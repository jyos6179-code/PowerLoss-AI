import { ElectricalReading } from '../types/powerloss';

export interface EnergyAnalyticsSummary {
  hasBaseline: boolean;
  totalObservedKwh: number | null;
  expectedBaselineKwh: number | null;
  excessEnergyKwh: number | null;
  estimatedTotalCostInr: number | null;
  estimatedExcessCostInr: number | null;
  potentialSavingsInr: number | null;
  excessSharePct: number | null;
}

export function calculateEnergyAnalytics(
  readings: ElectricalReading[],
  tariffInrPerKwh: number
): EnergyAnalyticsSummary {
  if (readings.length === 0) {
    return {
      hasBaseline: false,
      totalObservedKwh: null,
      expectedBaselineKwh: null,
      excessEnergyKwh: null,
      estimatedTotalCostInr: null,
      estimatedExcessCostInr: null,
      potentialSavingsInr: null,
      excessSharePct: null,
    };
  }

  const withBaseline = readings.filter(
    (r) => typeof r.expectedBaselineEnergy === 'number' && Number.isFinite(r.expectedBaselineEnergy)
  );

  // Latest cumulative energy minus earliest energy gives exact observed interval consumption
  const firstEnergy = readings[0].energy;
  const lastEnergy = readings[readings.length - 1].energy;
  const observedSpanKwh =
    readings.length > 1 && lastEnergy >= firstEnergy
      ? Number((lastEnergy - firstEnergy).toFixed(2))
      : Number(lastEnergy.toFixed(2));

  if (withBaseline.length === 0) {
    return {
      hasBaseline: false,
      totalObservedKwh: observedSpanKwh,
      expectedBaselineKwh: null,
      excessEnergyKwh: null,
      estimatedTotalCostInr: Number((observedSpanKwh * tariffInrPerKwh).toFixed(2)),
      estimatedExcessCostInr: null,
      potentialSavingsInr: null,
      excessSharePct: null,
    };
  }

  // Transparent calculation: Excess Energy = Observed - Expected Baseline
  const firstExpected = withBaseline[0].expectedBaselineEnergy!;
  const lastExpected = withBaseline[withBaseline.length - 1].expectedBaselineEnergy!;
  const expectedSpanKwh =
    withBaseline.length > 1 && lastExpected >= firstExpected
      ? Number((lastExpected - firstExpected).toFixed(2))
      : Number(lastExpected.toFixed(2));

  const excessEnergyKwh = Number(Math.max(0, observedSpanKwh - expectedSpanKwh).toFixed(2));
  const estimatedTotalCostInr = Number((observedSpanKwh * tariffInrPerKwh).toFixed(2));
  const estimatedExcessCostInr = Number((excessEnergyKwh * tariffInrPerKwh).toFixed(2));
  // Potential savings is conservatively estimated at ~75% of recoverable excess wastage
  const potentialSavingsInr = Number((estimatedExcessCostInr * 0.75).toFixed(2));
  const excessSharePct =
    observedSpanKwh > 0
      ? Number(((excessEnergyKwh / observedSpanKwh) * 100).toFixed(1))
      : 0;

  return {
    hasBaseline: true,
    totalObservedKwh: observedSpanKwh,
    expectedBaselineKwh: expectedSpanKwh,
    excessEnergyKwh,
    estimatedTotalCostInr,
    estimatedExcessCostInr,
    potentialSavingsInr,
    excessSharePct,
  };
}

export interface PeriodEnergyPoint {
  label: string;
  normalKwh: number;
  excessKwh: number;
  totalKwh: number;
  estimatedCostInr: number;
}

export function buildDailyEnergySeries(tariffInrPerKwh: number, scaleFactor = 1): PeriodEnergyPoint[] {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const normalVals = [41.2, 43.5, 42.8, 44.1, 45.0, 32.4, 28.9];
  const excessVals = [2.1, 3.8, 5.6, 2.9, 6.4, 1.8, 1.2];

  return days.map((label, idx) => {
    const normalKwh = Number((normalVals[idx] * scaleFactor).toFixed(2));
    const excessKwh = Number((excessVals[idx] * scaleFactor).toFixed(2));
    const totalKwh = Number((normalKwh + excessKwh).toFixed(2));
    return {
      label,
      normalKwh,
      excessKwh,
      totalKwh,
      estimatedCostInr: Number((totalKwh * tariffInrPerKwh).toFixed(2)),
    };
  });
}

export function buildWeeklyEnergySeries(tariffInrPerKwh: number): PeriodEnergyPoint[] {
  const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
  const normalVals = [274.5, 281.2, 269.8, 278.4];
  const excessVals = [18.4, 24.6, 15.2, 21.8];

  return weeks.map((label, idx) => {
    const normalKwh = normalVals[idx];
    const excessKwh = excessVals[idx];
    const totalKwh = Number((normalKwh + excessKwh).toFixed(2));
    return {
      label,
      normalKwh,
      excessKwh,
      totalKwh,
      estimatedCostInr: Number((totalKwh * tariffInrPerKwh).toFixed(2)),
    };
  });
}

export function buildMonthlyEnergySeries(tariffInrPerKwh: number): PeriodEnergyPoint[] {
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const normalVals = [1120, 1185, 1150, 1210, 1165, 1104];
  const excessVals = [78, 112, 86, 128, 94, 79];

  return months.map((label, idx) => {
    const normalKwh = normalVals[idx];
    const excessKwh = excessVals[idx];
    const totalKwh = normalKwh + excessKwh;
    return {
      label,
      normalKwh,
      excessKwh,
      totalKwh,
      estimatedCostInr: Number((totalKwh * tariffInrPerKwh).toFixed(2)),
    };
  });
}
