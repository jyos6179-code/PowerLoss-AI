import { ElectricalReading } from '../types/powerloss';

export type SimulatedAnomalyType =
  | 'overload'
  | 'voltage_sag'
  | 'pf_drop'
  | 'thermal_spike';

export function generateNextDemoReading(
  previous: ElectricalReading,
  tickCount: number,
  forcedAnomaly?: SimulatedAnomalyType
): ElectricalReading {
  const now = new Date();
  const phase = tickCount * 0.42;

  // Decide whether to trigger an occasional natural simulated anomaly (~14% chance or forced)
  let anomalyMode: SimulatedAnomalyType | null = forcedAnomaly ?? null;
  if (!anomalyMode && tickCount > 0 && tickCount % 8 === 0) {
    const modes: SimulatedAnomalyType[] = ['overload', 'voltage_sag', 'pf_drop', 'thermal_spike'];
    anomalyMode = modes[Math.floor(Math.random() * modes.length)];
  }

  let voltage = 230.0 + Math.sin(phase) * 2.2 + (Math.random() - 0.5) * 1.4;
  let current = 12.4 + Math.cos(phase * 0.7) * 1.1 + (Math.random() - 0.5) * 0.7;
  let powerFactor = 0.96 - Math.abs(Math.sin(phase * 0.5)) * 0.015 + (Math.random() - 0.5) * 0.01;
  let temperature = 38.0 + Math.sin(phase * 0.3) * 1.1 + (Math.random() - 0.5) * 0.6;

  if (anomalyMode === 'overload') {
    voltage = 225.4 + (Math.random() - 0.5) * 2;
    current = 22.8 + Math.random() * 2.6;
    powerFactor = 0.83 + Math.random() * 0.03;
    temperature = 55.2 + Math.random() * 4.5;
  } else if (anomalyMode === 'voltage_sag') {
    voltage = 198.5 + Math.random() * 5.0;
    current = 15.6 + Math.random() * 1.2;
    powerFactor = 0.90 + Math.random() * 0.02;
    temperature = 41.4 + Math.random() * 1.8;
  } else if (anomalyMode === 'pf_drop') {
    voltage = 231.2 + (Math.random() - 0.5) * 1.8;
    current = 15.4 + Math.random() * 1.5;
    powerFactor = 0.73 + Math.random() * 0.04;
    temperature = 43.2 + Math.random() * 1.5;
  } else if (anomalyMode === 'thermal_spike') {
    voltage = 229.6 + (Math.random() - 0.5) * 1.6;
    current = 13.8 + Math.random() * 1.1;
    powerFactor = 0.94 + Math.random() * 0.02;
    temperature = 64.5 + Math.random() * 3.8;
  }

  voltage = Number(voltage.toFixed(1));
  current = Number(current.toFixed(2));
  powerFactor = Number(Math.min(1, Math.max(0.55, powerFactor)).toFixed(2));
  temperature = Number(temperature.toFixed(1));

  const power = Number(((voltage * current * powerFactor) / 1000).toFixed(2));
  const intervalHours = 0.08; // Demo accelerated energy accumulation for clear visibility
  const expectedPower = 2.65;
  const energy = Number((previous.energy + power * intervalHours).toFixed(2));
  const prevExpected = previous.expectedBaselineEnergy ?? previous.energy;
  const expectedBaselineEnergy = Number((prevExpected + expectedPower * intervalHours).toFixed(2));

  return {
    id: `demo-${Date.now()}-${tickCount}`,
    timestamp: now.toISOString(),
    voltage,
    current,
    power,
    energy,
    powerFactor,
    temperature,
    expectedBaselineEnergy,
    source: 'demo',
  };
}
