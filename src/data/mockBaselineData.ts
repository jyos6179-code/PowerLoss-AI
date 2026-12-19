import {
  AlertItem,
  AppSettings,
  ElectricalReading,
  OperatingCondition,
} from '../types/powerloss';

export const DEFAULT_SETTINGS: AppSettings = {
  tariffInrPerKwh: 8,
  monitoringIntervalMs: 2500,
  thresholds: {
    voltage: {
      min: 205,
      max: 252,
      warningMin: 215,
      warningMax: 244,
      unit: 'V',
      label: 'Voltage',
    },
    current: {
      min: 2,
      max: 22,
      warningMin: 4,
      warningMax: 18,
      unit: 'A',
      label: 'Current',
    },
    power: {
      min: 0.4,
      max: 5.2,
      warningMin: 0.8,
      warningMax: 4.1,
      unit: 'kW',
      label: 'Power',
    },
    energy: {
      min: 0,
      max: 120,
      warningMin: 0,
      warningMax: 85,
      unit: 'kWh',
      label: 'Energy Consumption',
    },
    powerFactor: {
      min: 0.78,
      max: 1.0,
      warningMin: 0.88,
      warningMax: 1.0,
      unit: '',
      label: 'Power Factor',
    },
    temperature: {
      min: 18,
      max: 65,
      warningMin: 20,
      warningMax: 52,
      unit: '°C',
      label: 'Temperature',
    },
  },
  alertPreferences: {
    enableCriticalAlerts: true,
    enableWarningAlerts: true,
    enableInfoAlerts: true,
    autoGenerateAlerts: true,
  },
  theme: 'dark',
};

export function createInitialDemoReadings(): ElectricalReading[] {
  const now = Date.now();
  const readings: ElectricalReading[] = [];
  let cumulativeEnergy = 36.2;

  for (let i = 35; i >= 0; i--) {
    const ts = new Date(now - i * 5 * 60 * 1000);
    const wave = Math.sin((36 - i) * 0.35);
    const isPastSpike = i === 14;
    const isPastVoltageDip = i === 24;

    let voltage = Number((230.2 + wave * 1.8).toFixed(1));
    let current = Number((12.1 + wave * 0.9).toFixed(2));
    let powerFactor = Number((0.96 - Math.abs(wave) * 0.01).toFixed(2));
    let temperature = Number((37.4 + wave * 0.9).toFixed(1));

    if (isPastVoltageDip) {
      voltage = 208.4;
      current = 14.9;
      powerFactor = 0.9;
      temperature = 41.2;
    }

    if (isPastSpike) {
      voltage = 228.5;
      current = 20.8;
      powerFactor = 0.83;
      temperature = 54.6;
    }

    const power = Number(((voltage * current * powerFactor) / 1000).toFixed(2));
    const baselinePower = 2.62 + wave * 0.14;
    const intervalHours = 5 / 60;
    cumulativeEnergy = Number((cumulativeEnergy + power * intervalHours).toFixed(2));
    const expectedBaselineEnergy = Number((cumulativeEnergy - Math.max(0, (power - baselinePower) * intervalHours * (isPastSpike ? 2.4 : 1))).toFixed(2));

    // Ensure the latest reading aligns tightly with realistic sample numbers (230 V, 12.5 A, 2.65 kW, 45.8 kWh, 0.96, 38°C)
    if (i === 0) {
      voltage = 230.0;
      current = 12.5;
      powerFactor = 0.96;
      temperature = 38.0;
    }

    const finalPower = i === 0 ? 2.65 : power;
    const finalEnergy = i === 0 ? 45.8 : cumulativeEnergy;
    const finalExpected = i === 0 ? 44.3 : expectedBaselineEnergy;

    readings.push({
      id: `demo-init-${36 - i}`,
      timestamp: ts.toISOString(),
      voltage,
      current,
      power: finalPower,
      energy: finalEnergy,
      powerFactor,
      temperature,
      expectedBaselineEnergy: finalExpected,
      source: 'demo',
    });
  }

  return readings;
}

export const INITIAL_DEMO_ALERTS: AlertItem[] = [
  {
    id: 'ALT-1042',
    timestamp: new Date(Date.now() - 14 * 5 * 60 * 1000).toISOString(),
    parameter: 'Current & Power',
    parameterKey: 'current',
    observedValue: '20.8 A / 3.94 kW',
    expectedRange: '4.0 – 18.0 A',
    severity: 'Critical',
    status: 'Unread',
    anomalyScore: 0.84,
    operatingCondition: 'Overload-like behaviour',
    explanation:
      'Current surged 68% above recent operating baseline alongside elevated equipment temperature (54.6 °C) and reduced power factor (0.83).',
    suggestedAction:
      'Inspect connected inductive loads, verify breaker thermal margin, and compare against scheduled shift start.',
  },
  {
    id: 'ALT-1041',
    timestamp: new Date(Date.now() - 24 * 5 * 60 * 1000).toISOString(),
    parameter: 'Voltage',
    parameterKey: 'voltage',
    observedValue: '208.4 V',
    expectedRange: '215.0 – 244.0 V',
    severity: 'Warning',
    status: 'Reviewed',
    anomalyScore: 0.71,
    operatingCondition: 'Voltage deviation',
    explanation:
      'Line voltage dipped below configured warning minimum (215 V), increasing compensating current draw to sustain connected load.',
    suggestedAction:
      'Check incoming feeder regulation and monitor downstream voltage-sensitive equipment.',
  },
  {
    id: 'ALT-1039',
    timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    parameter: 'Power Factor',
    parameterKey: 'powerFactor',
    observedValue: '0.84',
    expectedRange: '0.88 – 1.00',
    severity: 'Informational',
    status: 'Resolved',
    anomalyScore: 0.59,
    operatingCondition: 'Power factor deviation',
    explanation:
      'Reactive power component rose temporarily during motor startup phase before stabilizing back to 0.96.',
    suggestedAction:
      'Verify capacitor bank switching schedule if low power factor persists during peak tariff windows.',
  },
];

export const PROJECT_INFO = {
  name: 'PowerLoss AI',
  title:
    'An Intelligent Machine Learning System for Electrical Anomaly Detection and Energy Wastage Monitoring',
  department: 'Department of Artificial Intelligence and Machine Learning',
  institution: 'Srinivas Institute of Technology, Mangalore',
  guide: {
    name: 'Nivin K S',
    role: 'Project Guide · Department of AIML',
  },
  team: [
    { name: 'Sakshi', usn: '4SN24AI039', role: 'ML Architecture & Anomaly Detection' },
    { name: 'Jyoti S B', usn: '4SN24AI015', role: 'Data Preprocessing & Feature Engineering' },
    { name: 'Vaibhavi', usn: '4SN24AI043', role: 'Explainable AI & Wastage Analytics' },
    { name: 'Megha', usn: '4SN24AI022', role: 'Frontend Dashboard & Integration' },
  ],
  objectives: [
    'Monitor electrical parameters (Voltage, Current, Power, Energy, Power Factor, Temperature) continuously in real time.',
    'Detect anomalies against learned normal consumption patterns using Isolation Forest.',
    'Classify known operating conditions using Random Forest / XGBoost when labeled patterns are available.',
    'Differentiate normal demand variations from abnormal electrical behaviour.',
    'Explain every flagged anomaly in clear engineering language using Explainable AI feature contributions.',
    'Estimate excess energy consumption (kWh) and associated electricity cost wastage transparently.',
  ],
  methodology: [
    {
      step: '01',
      title: 'Data Acquisition',
      detail: 'Collect timestamped electrical parameters from live telemetry streams or uploaded CSV sensor logs.',
    },
    {
      step: '02',
      title: 'Data Preprocessing',
      detail: 'Impute missing readings, discard physically invalid outliers, align timestamps, and standardize numeric scales.',
    },
    {
      step: '03',
      title: 'Feature Engineering',
      detail: 'Extract cyclical time-of-day, day-of-week, rolling mean load, and rolling standard deviation features.',
    },
    {
      step: '04',
      title: 'Machine Learning Models',
      detail: 'Run unsupervised Isolation Forest for anomaly scoring and supervised Random Forest for operating-condition classification.',
    },
    {
      step: '05',
      title: 'Explainable AI',
      detail: 'Quantify per-parameter contributions to clarify why an observation deviated from baseline.',
    },
    {
      step: '06',
      title: 'Dashboard & Alerts',
      detail: 'Compute excess energy and cost wastage, surface prioritized alerts, and export actionable engineering reports.',
    },
  ],
  researchGap: [
    'Existing energy monitors report raw consumption totals but often fail to distinguish expected operational load changes from abnormal electrical behaviour.',
    'Unsupervised anomaly detectors flag outliers without classifying known operating conditions such as overload-like behaviour or power factor degradation.',
    'Black-box AI anomaly scores are difficult for facility operators and maintenance engineers to interpret and trust.',
    'Many academic monitoring prototypes omit transparent excess-energy (kWh) and financial cost wastage estimation.',
    'Controlled real-world validation against diverse commercial and institutional load profiles remains critical.',
  ],
  literatureReview: [
    {
      id: 1,
      authors: 'Liu, F. T., Ting, K. M., & Zhou, Z.-H.',
      year: '2008',
      title: 'Isolation Forest',
      venue: 'Eighth IEEE International Conference on Data Mining (ICDM), pp. 413–422',
    },
    {
      id: 2,
      authors: 'Breiman, L.',
      year: '2001',
      title: 'Random Forests',
      venue: 'Machine Learning, Vol. 45, No. 1, pp. 5–32, Springer',
    },
    {
      id: 3,
      authors: 'Chen, T., & Guestrin, C.',
      year: '2016',
      title: 'XGBoost: A Scalable Tree Boosting System',
      venue: 'Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining, pp. 785–794',
    },
    {
      id: 4,
      authors: 'Lundberg, S. M., & Lee, S.-I.',
      year: '2017',
      title: 'A Unified Approach to Interpreting Model Predictions (SHAP)',
      venue: 'Advances in Neural Information Processing Systems (NeurIPS), Vol. 30, pp. 4765–4774',
    },
    {
      id: 5,
      authors: 'Himeur, Y., Ghanem, K., Alsalemi, A., Bensaali, F., & Amira, A.',
      year: '2021',
      title: 'Artificial Intelligence Based Anomaly Detection of Energy Consumption in Buildings: A Review, Current Trends and New Perspectives',
      venue: 'Applied Energy, Vol. 287, 116601, Elsevier',
    },
    {
      id: 6,
      authors: 'Fan, C., Xiao, F., Zhao, Y., & Wang, J.',
      year: '2018',
      title: 'Analytical Investigation of Autoencoder-Based Methods for Unsupervised Anomaly Detection in Building Energy Data',
      venue: 'Applied Energy, Vol. 211, pp. 1123–1135, Elsevier',
    },
    {
      id: 7,
      authors: 'Zhang, W., Yang, D., & Wang, H.',
      year: '2019',
      title: 'Data-Driven Methods for Predictive Maintenance of Industrial Equipment: A Survey',
      venue: 'IEEE Systems Journal, Vol. 13, No. 3, pp. 2213–2227',
    },
    {
      id: 8,
      authors: 'Miller, C., & Meggers, F.',
      year: '2017',
      title: 'Mining Electrical Meter Data to Predict Principal Building Use, Performance Class, and Operations Strategy for Hundreds of Non-Residential Buildings',
      venue: 'Energy and Buildings, Vol. 156, pp. 360–373, Elsevier',
    },
  ],
};

export const CONDITION_COLORS: Record<OperatingCondition, string> = {
  'Normal operation': '#10B981',
  'Overload-like behaviour': '#EF4444',
  'Voltage deviation': '#F59E0B',
  'Unusual power consumption': '#F97316',
  'Temperature deviation': '#EF4444',
  'Power factor deviation': '#38BDF8',
};

export function generateSampleCsvContent(): string {
  const headers = 'timestamp,voltage,current,power,energy,power_factor,temperature';
  const rows: string[] = [headers];
  const baseTime = new Date(Date.now() - 48 * 15 * 60 * 1000);
  let energy = 18.4;

  for (let i = 0; i < 48; i++) {
    const ts = new Date(baseTime.getTime() + i * 15 * 60 * 1000).toISOString();
    const wave = Math.sin(i * 0.35);

    let voltage = Number((230.0 + wave * 2.1).toFixed(2));
    let current = Number((12.2 + wave * 1.1).toFixed(2));
    let pf = Number((0.96 - Math.abs(wave) * 0.015).toFixed(2));
    let temp = Number((37.5 + wave * 1.2).toFixed(1));

    // Inject realistic labeled test scenarios for evaluation
    if (i === 12 || i === 13) {
      // Overload-like behaviour
      voltage = 226.4;
      current = 21.6;
      pf = 0.85;
      temp = 56.2;
    } else if (i === 22) {
      // Voltage deviation (sag)
      voltage = 201.5;
      current = 14.8;
      pf = 0.91;
      temp = 41.0;
    } else if (i === 31) {
      // Power factor deviation
      voltage = 231.0;
      current = 15.2;
      pf = 0.74;
      temp = 42.5;
    } else if (i === 39) {
      // Temperature deviation
      voltage = 229.8;
      current = 13.4;
      pf = 0.95;
      temp = 63.4;
    } else if (i === 43) {
      // Unusual power consumption spike
      voltage = 236.2;
      current = 19.5;
      pf = 0.93;
      temp = 47.8;
    }

    const power = Number(((voltage * current * pf) / 1000).toFixed(2));
    energy = Number((energy + power * 0.25).toFixed(2));
    rows.push(`${ts},${voltage},${current},${power},${energy},${pf},${temp}`);
  }

  return rows.join('\n');
}
