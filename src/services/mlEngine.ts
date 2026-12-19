import {
  AnomalyDetectionResult,
  AppSettings,
  ElectricalParameterKey,
  ElectricalReading,
  FeatureContribution,
  OperatingCondition,
  PreprocessingReport,
  SeverityLevel,
} from '../types/powerloss';

// Deterministic PRNG for reproducible tree ensembles
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function harmonicNumber(n: number): number {
  if (n <= 1) return 0;
  return Math.log(n) + 0.5772156649;
}

function averagePathLengthC(n: number): number {
  if (n <= 1) return 0;
  if (n === 2) return 1;
  return 2 * harmonicNumber(n - 1) - (2 * (n - 1)) / n;
}

interface IsolationNode {
  isLeaf: boolean;
  size: number;
  splitFeature?: number;
  splitValue?: number;
  left?: IsolationNode;
  right?: IsolationNode;
}

export class IsolationForest {
  private trees: IsolationNode[] = [];
  private subsampleSize = 128;
  private maxDepth = 7;
  private nFeatures = 8;
  private rng = mulberry32(42024);

  constructor(private nTrees = 64, subsampleSize = 128, seed = 42024) {
    this.subsampleSize = subsampleSize;
    this.rng = mulberry32(seed);
  }

  fit(vectors: number[][]): void {
    if (vectors.length === 0) return;
    this.nFeatures = vectors[0].length;
    const effectiveSample = Math.min(this.subsampleSize, vectors.length);
    this.subsampleSize = Math.max(4, effectiveSample);
    this.maxDepth = Math.ceil(Math.log2(this.subsampleSize));
    this.trees = [];

    for (let t = 0; t < this.nTrees; t++) {
      const sample: number[][] = [];
      for (let i = 0; i < this.subsampleSize; i++) {
        const idx = Math.floor(this.rng() * vectors.length);
        sample.push(vectors[idx]);
      }
      this.trees.push(this.buildTree(sample, 0));
    }
  }

  private buildTree(data: number[][], depth: number): IsolationNode {
    if (depth >= this.maxDepth || data.length <= 1) {
      return { isLeaf: true, size: data.length };
    }

    // Pick a feature that has non-zero spread
    const candidateFeatures = Array.from({ length: this.nFeatures }, (_, i) => i);
    for (let i = candidateFeatures.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [candidateFeatures[i], candidateFeatures[j]] = [
        candidateFeatures[j],
        candidateFeatures[i],
      ];
    }

    let chosenFeature = -1;
    let minVal = 0;
    let maxVal = 0;

    for (const f of candidateFeatures) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const row of data) {
        if (row[f] < lo) lo = row[f];
        if (row[f] > hi) hi = row[f];
      }
      if (hi - lo > 1e-9) {
        chosenFeature = f;
        minVal = lo;
        maxVal = hi;
        break;
      }
    }

    if (chosenFeature === -1) {
      return { isLeaf: true, size: data.length };
    }

    const splitValue = minVal + this.rng() * (maxVal - minVal);
    const leftData: number[][] = [];
    const rightData: number[][] = [];

    for (const row of data) {
      if (row[chosenFeature] < splitValue) {
        leftData.push(row);
      } else {
        rightData.push(row);
      }
    }

    return {
      isLeaf: false,
      size: data.length,
      splitFeature: chosenFeature,
      splitValue,
      left: this.buildTree(leftData, depth + 1),
      right: this.buildTree(rightData, depth + 1),
    };
  }

  private pathLength(
    node: IsolationNode,
    point: number[],
    depth: number,
    featureSplitCounts: number[]
  ): number {
    if (node.isLeaf || node.splitFeature === undefined || node.splitValue === undefined) {
      return depth + averagePathLengthC(node.size);
    }
    // Weight early splits higher because isolating near the root indicates stronger anomaly contribution
    featureSplitCounts[node.splitFeature] += 1 / (depth + 1);
    if (point[node.splitFeature] < node.splitValue) {
      return node.left
        ? this.pathLength(node.left, point, depth + 1, featureSplitCounts)
        : depth + 1;
    }
    return node.right
      ? this.pathLength(node.right, point, depth + 1, featureSplitCounts)
      : depth + 1;
  }

  score(point: number[]): { anomalyScore: number; featureSplitWeights: number[] } {
    if (this.trees.length === 0) {
      return { anomalyScore: 0.35, featureSplitWeights: point.map(() => 0) };
    }
    const c = averagePathLengthC(this.subsampleSize);
    if (c <= 0) {
      return { anomalyScore: 0.35, featureSplitWeights: point.map(() => 0) };
    }
    const featureSplitCounts = new Array(this.nFeatures).fill(0);
    let totalPath = 0;
    for (const tree of this.trees) {
      totalPath += this.pathLength(tree, point, 0, featureSplitCounts);
    }
    const avgPath = totalPath / this.trees.length;
    const rawScore = Math.pow(2, -avgPath / c);
    return {
      anomalyScore: Number(Math.min(0.99, Math.max(0.05, rawScore)).toFixed(3)),
      featureSplitWeights: featureSplitCounts.map((v) => v / this.trees.length),
    };
  }
}

interface CartNode {
  isLeaf: boolean;
  classProbs?: number[];
  splitFeature?: number;
  splitValue?: number;
  left?: CartNode;
  right?: CartNode;
}

const OPERATING_CONDITIONS: OperatingCondition[] = [
  'Normal operation',
  'Overload-like behaviour',
  'Voltage deviation',
  'Unusual power consumption',
  'Temperature deviation',
  'Power factor deviation',
];

export class RandomForestClassifier {
  private trees: CartNode[] = [];
  private nClasses = OPERATING_CONDITIONS.length;
  private rng = mulberry32(99173);

  constructor(private nTrees = 25, private maxDepth = 6, seed = 99173) {
    this.rng = mulberry32(seed);
  }

  fit(X: number[][], y: number[]): void {
    if (X.length === 0) return;
    this.trees = [];
    const nFeatures = X[0].length;
    const mTry = Math.max(2, Math.floor(Math.sqrt(nFeatures)));

    for (let t = 0; t < this.nTrees; t++) {
      const bootX: number[][] = [];
      const bootY: number[] = [];
      for (let i = 0; i < X.length; i++) {
        const idx = Math.floor(this.rng() * X.length);
        bootX.push(X[idx]);
        bootY.push(y[idx]);
      }
      this.trees.push(this.buildTree(bootX, bootY, 0, mTry, nFeatures));
    }
  }

  private classDistribution(y: number[]): number[] {
    const counts = new Array(this.nClasses).fill(0);
    for (const label of y) {
      counts[label] += 1;
    }
    const total = y.length || 1;
    return counts.map((c) => c / total);
  }

  private gini(y: number[]): number {
    if (y.length === 0) return 0;
    const probs = this.classDistribution(y);
    let sumSq = 0;
    for (const p of probs) sumSq += p * p;
    return 1 - sumSq;
  }

  private buildTree(
    X: number[][],
    y: number[],
    depth: number,
    mTry: number,
    nFeatures: number
  ): CartNode {
    const dist = this.classDistribution(y);
    const isPure = dist.some((p) => p === 1);
    if (depth >= this.maxDepth || X.length <= 4 || isPure) {
      return { isLeaf: true, classProbs: dist };
    }

    // Select mTry random features
    const allFeatures = Array.from({ length: nFeatures }, (_, i) => i);
    for (let i = allFeatures.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [allFeatures[i], allFeatures[j]] = [allFeatures[j], allFeatures[i]];
    }
    const selectedFeatures = allFeatures.slice(0, mTry);

    let bestGini = Infinity;
    let bestFeature = -1;
    let bestThreshold = 0;

    for (const f of selectedFeatures) {
      const vals = Array.from(new Set(X.map((row) => row[f]))).sort((a, b) => a - b);
      if (vals.length <= 1) continue;
      const step = Math.max(1, Math.floor(vals.length / 10));
      for (let i = 0; i < vals.length - 1; i += step) {
        const thresh = (vals[i] + vals[i + 1]) / 2;
        const leftY: number[] = [];
        const rightY: number[] = [];
        for (let r = 0; r < X.length; r++) {
          if (X[r][f] <= thresh) leftY.push(y[r]);
          else rightY.push(y[r]);
        }
        if (leftY.length === 0 || rightY.length === 0) continue;
        const weightedGini =
          (leftY.length / y.length) * this.gini(leftY) +
          (rightY.length / y.length) * this.gini(rightY);
        if (weightedGini < bestGini) {
          bestGini = weightedGini;
          bestFeature = f;
          bestThreshold = thresh;
        }
      }
    }

    if (bestFeature === -1) {
      return { isLeaf: true, classProbs: dist };
    }

    const leftX: number[][] = [];
    const leftY: number[] = [];
    const rightX: number[][] = [];
    const rightY: number[] = [];

    for (let r = 0; r < X.length; r++) {
      if (X[r][bestFeature] <= bestThreshold) {
        leftX.push(X[r]);
        leftY.push(y[r]);
      } else {
        rightX.push(X[r]);
        rightY.push(y[r]);
      }
    }

    return {
      isLeaf: false,
      splitFeature: bestFeature,
      splitValue: bestThreshold,
      left: this.buildTree(leftX, leftY, depth + 1, mTry, nFeatures),
      right: this.buildTree(rightX, rightY, depth + 1, mTry, nFeatures),
    };
  }

  private predictTree(node: CartNode, point: number[]): number[] {
    if (node.isLeaf || node.splitFeature === undefined || node.splitValue === undefined) {
      return node.classProbs ?? new Array(this.nClasses).fill(1 / this.nClasses);
    }
    if (point[node.splitFeature] <= node.splitValue) {
      return node.left ? this.predictTree(node.left, point) : node.classProbs ?? [];
    }
    return node.right ? this.predictTree(node.right, point) : node.classProbs ?? [];
  }

  predict(point: number[]): {
    condition: OperatingCondition;
    confidence: number;
    probabilities: Record<OperatingCondition, number>;
  } {
    const sumProbs = new Array(this.nClasses).fill(0);
    for (const tree of this.trees) {
      const probs = this.predictTree(tree, point);
      for (let c = 0; c < this.nClasses; c++) {
        sumProbs[c] += probs[c] || 0;
      }
    }
    const avgProbs = sumProbs.map((s) => s / (this.trees.length || 1));

    let bestIdx = 0;
    for (let c = 1; c < this.nClasses; c++) {
      if (avgProbs[c] > avgProbs[bestIdx]) bestIdx = c;
    }

    const probabilities = {} as Record<OperatingCondition, number>;
    OPERATING_CONDITIONS.forEach((cond, idx) => {
      probabilities[cond] = Number(avgProbs[idx].toFixed(3));
    });

    return {
      condition: OPERATING_CONDITIONS[bestIdx],
      confidence: Number(avgProbs[bestIdx].toFixed(3)),
      probabilities,
    };
  }
}

export interface FeatureStats {
  means: number[];
  stds: number[];
}

export interface EngineeredReading {
  reading: ElectricalReading;
  rawVector: number[]; // [voltage, current, power, energy, powerFactor, temperature, rollingPowerMean, rollingPowerDev]
  normalizedVector: number[];
  hourOfDay: number;
  dayOfWeek: number;
  rollingPowerMean: number;
  rollingPowerDev: number;
}

const FEATURE_LABELS = [
  { key: 'voltage' as const, label: 'Voltage (V)' },
  { key: 'current' as const, label: 'Current (A)' },
  { key: 'power' as const, label: 'Power (kW)' },
  { key: 'energy' as const, label: 'Energy (kWh)' },
  { key: 'powerFactor' as const, label: 'Power Factor' },
  { key: 'temperature' as const, label: 'Temperature (°C)' },
  { key: 'rollingLoad' as const, label: 'Rolling Load Mean (kW)' },
  { key: 'timeOfDay' as const, label: 'Rolling Load Deviation (kW)' },
];

export function preprocessReadings(
  rawReadings: Partial<ElectricalReading>[]
): {
  engineered: EngineeredReading[];
  report: PreprocessingReport;
  stats: FeatureStats;
} {
  const totalRows = rawReadings.length;
  let missingValuesImputed = 0;
  let invalidRowsRemoved = 0;

  // Step 1: Filter physically invalid entries and collect column means for imputation
  const validDrafts: Partial<ElectricalReading>[] = [];
  const colSums: Record<ElectricalParameterKey, number> = {
    voltage: 0,
    current: 0,
    power: 0,
    energy: 0,
    powerFactor: 0,
    temperature: 0,
  };
  const colCounts: Record<ElectricalParameterKey, number> = {
    voltage: 0,
    current: 0,
    power: 0,
    energy: 0,
    powerFactor: 0,
    temperature: 0,
  };

  for (const row of rawReadings) {
    const ts = row.timestamp ? Date.parse(row.timestamp) : NaN;
    const hasInvalidNegative =
      (row.voltage !== undefined && (!Number.isFinite(row.voltage) || row.voltage < 0 || row.voltage > 500)) ||
      (row.current !== undefined && (!Number.isFinite(row.current) || row.current < 0 || row.current > 200)) ||
      (row.power !== undefined && (!Number.isFinite(row.power) || row.power < 0 || row.power > 100)) ||
      (row.powerFactor !== undefined && (!Number.isFinite(row.powerFactor) || row.powerFactor < 0 || row.powerFactor > 1.05));

    if (Number.isNaN(ts) || hasInvalidNegative) {
      invalidRowsRemoved++;
      continue;
    }

    (['voltage', 'current', 'power', 'energy', 'powerFactor', 'temperature'] as ElectricalParameterKey[]).forEach(
      (key) => {
        const val = row[key];
        if (typeof val === 'number' && Number.isFinite(val)) {
          colSums[key] += val;
          colCounts[key] += 1;
        }
      }
    );

    validDrafts.push(row);
  }

  const fallbackDefaults: Record<ElectricalParameterKey, number> = {
    voltage: 230,
    current: 12.5,
    power: 2.65,
    energy: 40.0,
    powerFactor: 0.96,
    temperature: 38,
  };

  const colMeans: Record<ElectricalParameterKey, number> = { ...fallbackDefaults };
  (['voltage', 'current', 'power', 'energy', 'powerFactor', 'temperature'] as ElectricalParameterKey[]).forEach(
    (key) => {
      if (colCounts[key] > 0) {
        colMeans[key] = colSums[key] / colCounts[key];
      }
    }
  );

  // Step 2: Impute missing values and align chronologically
  const cleaned: ElectricalReading[] = validDrafts
    .map((row, idx) => {
      const impute = (key: ElectricalParameterKey): number => {
        const val = row[key];
        if (typeof val === 'number' && Number.isFinite(val)) {
          return val;
        }
        missingValuesImputed++;
        return Number(colMeans[key].toFixed(2));
      };

      const voltage = impute('voltage');
      const current = impute('current');
      const powerFactor = impute('powerFactor');
      const power =
        typeof row.power === 'number' && Number.isFinite(row.power)
          ? row.power
          : Number(((voltage * current * powerFactor) / 1000).toFixed(2));
      if (typeof row.power !== 'number' || !Number.isFinite(row.power)) {
        missingValuesImputed++;
      }

      return {
        id: row.id || `rec-${idx + 1}`,
        timestamp: new Date(row.timestamp!).toISOString(),
        voltage,
        current,
        power,
        energy: impute('energy'),
        powerFactor,
        temperature: impute('temperature'),
        expectedBaselineEnergy: row.expectedBaselineEnergy,
        source: row.source || 'demo',
      };
    })
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

  // Step 3: Time-based features & rolling window statistics (window = 5)
  const rollingWindowSize = 5;
  const rawVectors: number[][] = [];
  const tempMeta: Array<{
    reading: ElectricalReading;
    hourOfDay: number;
    dayOfWeek: number;
    rollingPowerMean: number;
    rollingPowerDev: number;
  }> = [];

  for (let i = 0; i < cleaned.length; i++) {
    const r = cleaned[i];
    const d = new Date(r.timestamp);
    const start = Math.max(0, i - rollingWindowSize + 1);
    const slice = cleaned.slice(start, i + 1);
    const rollingPowerMean =
      slice.reduce((acc, item) => acc + item.power, 0) / Math.max(1, slice.length);
    const rollingPowerDev = r.power - rollingPowerMean;

    const vec = [
      r.voltage,
      r.current,
      r.power,
      r.energy,
      r.powerFactor,
      r.temperature,
      Number(rollingPowerMean.toFixed(3)),
      Number(rollingPowerDev.toFixed(3)),
    ];
    rawVectors.push(vec);
    tempMeta.push({
      reading: r,
      hourOfDay: d.getHours(),
      dayOfWeek: d.getDay(),
      rollingPowerMean,
      rollingPowerDev,
    });
  }

  // Step 4: Z-score normalization parameters
  const dim = 8;
  const means = new Array(dim).fill(0);
  const stds = new Array(dim).fill(1);

  if (rawVectors.length > 0) {
    for (let f = 0; f < dim; f++) {
      means[f] = rawVectors.reduce((s, v) => s + v[f], 0) / rawVectors.length;
      const variance =
        rawVectors.reduce((s, v) => s + Math.pow(v[f] - means[f], 2), 0) /
        Math.max(1, rawVectors.length);
      stds[f] = Math.max(0.001, Math.sqrt(variance));
    }
  }

  const engineered: EngineeredReading[] = tempMeta.map((meta, idx) => {
    const rawVector = rawVectors[idx];
    const normalizedVector = rawVector.map((v, f) => (v - means[f]) / stds[f]);
    return {
      ...meta,
      rawVector,
      normalizedVector,
    };
  });

  return {
    engineered,
    stats: { means, stds },
    report: {
      totalRows,
      validRows: cleaned.length,
      missingValuesImputed,
      invalidRowsRemoved,
      normalizedFeatures: [
        'voltage',
        'current',
        'power',
        'energy',
        'power_factor',
        'temperature',
        'rolling_power_mean',
        'rolling_power_deviation',
      ],
      rollingWindowSize,
      extractedTimeFeatures: ['hour_of_day', 'day_of_week', 'rolling_5pt_mean', 'rolling_5pt_deviation'],
    },
  };
}

// Build labeled training dataset for the Random Forest operating-condition classifier
function buildLabeledTrainingCorpus(): { X: number[][]; y: number[] } {
  const rng = mulberry32(202604);
  const rand = (min: number, max: number) => min + rng() * (max - min);
  const X: number[][] = [];
  const y: number[] = [];

  // Class 0: Normal operation (80 samples)
  for (let i = 0; i < 80; i++) {
    const v = rand(222, 238);
    const c = rand(9.5, 15.5);
    const pf = rand(0.93, 0.99);
    const p = (v * c * pf) / 1000;
    const t = rand(33, 44);
    const dev = rand(-0.25, 0.25);
    X.push([v, c, p, rand(20, 60), pf, t, p - dev, dev]);
    y.push(0);
  }

  // Class 1: Overload-like behaviour (56 samples)
  for (let i = 0; i < 56; i++) {
    const v = rand(220, 234);
    const c = rand(18.5, 28.0);
    const pf = rand(0.81, 0.92);
    const p = (v * c * pf) / 1000;
    const t = rand(49, 66);
    const dev = rand(0.8, 2.5);
    X.push([v, c, p, rand(35, 85), pf, t, p - dev, dev]);
    y.push(1);
  }

  // Class 2: Voltage deviation (56 samples)
  for (let i = 0; i < 56; i++) {
    const isSag = i % 2 === 0;
    const v = isSag ? rand(185, 211) : rand(247, 268);
    const c = rand(10.5, 16.5);
    const pf = rand(0.89, 0.96);
    const p = (v * c * pf) / 1000;
    const t = rand(35, 47);
    const dev = rand(-0.4, 0.6);
    X.push([v, c, p, rand(20, 65), pf, t, p - dev, dev]);
    y.push(2);
  }

  // Class 3: Unusual power consumption (56 samples)
  for (let i = 0; i < 56; i++) {
    const v = rand(226, 240);
    const c = rand(16.0, 21.0);
    const pf = rand(0.91, 0.97);
    const p = (v * c * pf) / 1000;
    const t = rand(40, 50);
    const dev = rand(0.75, 2.2);
    X.push([v, c, p, rand(40, 95), pf, t, p - dev, dev]);
    y.push(3);
  }

  // Class 4: Temperature deviation (56 samples)
  for (let i = 0; i < 56; i++) {
    const v = rand(224, 236);
    const c = rand(11.0, 15.8);
    const pf = rand(0.92, 0.98);
    const p = (v * c * pf) / 1000;
    const t = rand(54, 72);
    const dev = rand(-0.2, 0.45);
    X.push([v, c, p, rand(25, 70), pf, t, p - dev, dev]);
    y.push(4);
  }

  // Class 5: Power factor deviation (56 samples)
  for (let i = 0; i < 56; i++) {
    const v = rand(224, 236);
    const c = rand(12.0, 17.5);
    const pf = rand(0.66, 0.84);
    const p = (v * c * pf) / 1000;
    const t = rand(36, 48);
    const dev = rand(-0.3, 0.5);
    X.push([v, c, p, rand(25, 65), pf, t, p - dev, dev]);
    y.push(5);
  }

  return { X, y };
}

// Generate normal baseline vectors for Isolation Forest training
function buildBaselineIsolationCorpus(): number[][] {
  const rng = mulberry32(13579);
  const rand = (min: number, max: number) => min + rng() * (max - min);
  const vectors: number[][] = [];
  for (let i = 0; i < 180; i++) {
    const v = 230 + (rng() - 0.5) * 8; // 226 - 234 V
    const c = 12.2 + (rng() - 0.5) * 3.6; // 10.4 - 14.0 A
    const pf = 0.96 - rng() * 0.03; // 0.93 - 0.96
    const p = (v * c * pf) / 1000;
    const e = rand(22, 65);
    const t = 38 + (rng() - 0.5) * 5.5; // 35.2 - 40.7 C
    const dev = (rng() - 0.5) * 0.35;
    vectors.push([v, c, p, e, pf, t, p - dev, dev]);
  }
  return vectors;
}

class PowerLossMLEngine {
  private isoForest: IsolationForest;
  private randomForest: RandomForestClassifier;
  private baselineMeans: number[];
  private baselineStds: number[];

  constructor() {
    this.isoForest = new IsolationForest(64, 128, 42024);
    this.randomForest = new RandomForestClassifier(25, 6, 99173);

    const baselineCorpus = buildBaselineIsolationCorpus();
    const dim = baselineCorpus[0].length;
    this.baselineMeans = new Array(dim).fill(0);
    this.baselineStds = new Array(dim).fill(1);

    for (let f = 0; f < dim; f++) {
      this.baselineMeans[f] =
        baselineCorpus.reduce((s, r) => s + r[f], 0) / baselineCorpus.length;
      const variance =
        baselineCorpus.reduce(
          (s, r) => s + Math.pow(r[f] - this.baselineMeans[f], 2),
          0
        ) / baselineCorpus.length;
      this.baselineStds[f] = Math.max(0.01, Math.sqrt(variance));
    }

    const normalizedBaseline = baselineCorpus.map((row) =>
      row.map((val, f) => (val - this.baselineMeans[f]) / this.baselineStds[f])
    );
    this.isoForest.fit(normalizedBaseline);

    const { X, y } = buildLabeledTrainingCorpus();
    this.randomForest.fit(X, y);
  }

  evaluateReading(
    engineered: EngineeredReading,
    settings: AppSettings,
    customForest?: IsolationForest,
    customStats?: FeatureStats
  ): AnomalyDetectionResult {
    const { reading, rawVector } = engineered;
    const means = customStats ? customStats.means : this.baselineMeans;
    const stds = customStats ? customStats.stds : this.baselineStds;
    const forest = customForest ?? this.isoForest;

    const normVec = rawVector.map((v, f) => (v - means[f]) / Math.max(0.01, stds[f]));
    const { anomalyScore, featureSplitWeights } = forest.score(normVec);
    const rfResult = this.randomForest.predict(rawVector);

    // Check configured thresholds
    const breachedParams: ElectricalParameterKey[] = [];
    let hasCriticalThresholdBreach = false;
    let hasWarningThresholdBreach = false;

    const checkParam = (key: ElectricalParameterKey, value: number) => {
      const t = settings.thresholds[key];
      if (value < t.min || value > t.max) {
        breachedParams.push(key);
        hasCriticalThresholdBreach = true;
      } else if (value < t.warningMin || value > t.warningMax) {
        breachedParams.push(key);
        hasWarningThresholdBreach = true;
      }
    };

    checkParam('voltage', reading.voltage);
    checkParam('current', reading.current);
    checkParam('power', reading.power);
    checkParam('powerFactor', reading.powerFactor);
    checkParam('temperature', reading.temperature);

    const isIsolationAnomaly = anomalyScore >= 0.62;
    const isAnomaly = isIsolationAnomaly || breachedParams.length > 0;

    let severity: SeverityLevel = 'Normal';
    if (hasCriticalThresholdBreach || anomalyScore >= 0.78) {
      severity = 'Critical';
    } else if (hasWarningThresholdBreach || anomalyScore >= 0.65) {
      severity = 'Warning';
    } else if (isAnomaly) {
      severity = 'Informational';
    }

    // Build illustrative feature attribution combining Isolation Forest split weights and Z-scores
    const rawWeights = FEATURE_LABELS.map((meta, idx) => {
      const z = (rawVector[idx] - means[idx]) / Math.max(0.05, stds[idx]);
      const absZ = Math.abs(z);
      const treeW = featureSplitWeights[idx] || 0;
      const combined = absZ * 0.7 + treeW * 1.4;
      return { meta, idx, z, combined };
    });

    const totalCombined =
      rawWeights.reduce((s, item) => s + item.combined, 0) || 1;

    const featureContributions: FeatureContribution[] = rawWeights
      .map((item) => {
        const pct = Number(((item.combined / totalCombined) * 100).toFixed(1));
        const direction: FeatureContribution['direction'] =
          item.z > 0.45 ? 'increase' : item.z < -0.45 ? 'decrease' : 'neutral';
        const diffDesc =
          direction === 'increase'
            ? 'above baseline mean'
            : direction === 'decrease'
              ? 'below baseline mean'
              : 'within normal baseline band';

        return {
          feature: item.meta.label,
          key: item.meta.key,
          observedValue: Number(rawVector[item.idx].toFixed(2)),
          baselineMean: Number(means[item.idx].toFixed(2)),
          zScore: Number(item.z.toFixed(2)),
          contributionPct: pct,
          direction,
          explanation: `${item.meta.label} measured ${rawVector[item.idx].toFixed(2)} vs baseline ${means[item.idx].toFixed(2)} (${diffDesc}, z = ${item.z.toFixed(2)}).`,
        };
      })
      .sort((a, b) => b.contributionPct - a.contributionPct);

    const detectedParameters: ElectricalParameterKey[] =
      breachedParams.length > 0
        ? breachedParams
        : (featureContributions
            .filter(
              (fc) =>
                fc.key !== 'rollingLoad' &&
                fc.key !== 'timeOfDay' &&
                Math.abs(fc.zScore) >= 1.5
            )
            .slice(0, 3)
            .map((fc) => fc.key) as ElectricalParameterKey[]);

    // Plain-language explanation
    const plainLanguageSummary: string[] = [];
    if (!isAnomaly) {
      plainLanguageSummary.push(
        'All monitored electrical parameters align closely with the learned baseline operating distribution.'
      );
      plainLanguageSummary.push(
        `Isolation Forest path-length score (${anomalyScore.toFixed(2)}) remains below the anomaly decision boundary (0.62).`
      );
    } else {
      const topContributors = featureContributions.slice(0, 3);
      topContributors.forEach((fc) => {
        if (Math.abs(fc.zScore) >= 1.0) {
          plainLanguageSummary.push(
            `${fc.feature} is ${fc.direction === 'increase' ? 'significantly higher' : 'notably lower'} than its learned baseline (${fc.observedValue} vs ${fc.baselineMean}).`
          );
        }
      });
      if (plainLanguageSummary.length === 0) {
        plainLanguageSummary.push(
          'The combined multi-parameter measurement vector differs from typical historical operating patterns.'
        );
      } else {
        plainLanguageSummary.push(
          'The combined measurements diverge from normal operating behaviour identified by the Isolation Forest ensemble.'
        );
      }
    }

    const recommendedActions = buildInspectionRecommendations(
      isAnomaly ? rfResult.condition : 'Normal operation',
      detectedParameters
    );

    const finalCondition: OperatingCondition = isAnomaly
      ? rfResult.condition === 'Normal operation'
        ? 'Unusual power consumption'
        : rfResult.condition
      : 'Normal operation';

    return {
      readingId: reading.id,
      timestamp: reading.timestamp,
      isAnomaly,
      anomalyLabel: isAnomaly ? 'Anomaly' : 'Normal',
      anomalyScore,
      severity,
      operatingCondition: finalCondition,
      conditionConfidence: rfResult.confidence,
      conditionProbabilities: rfResult.probabilities,
      detectedParameters,
      featureContributions,
      plainLanguageSummary,
      recommendedActions,
      modelOrigin: 'Trained TypeScript Isolation Forest + Random Forest',
      attributionMethod: 'Illustrative Local Feature Attribution (Tree-Split & Z-Score)',
    };
  }

  analyzeDataset(
    rawRows: Partial<ElectricalReading>[],
    settings: AppSettings
  ): {
    preprocessing: PreprocessingReport;
    results: Array<{ reading: ElectricalReading; detection: AnomalyDetectionResult }>;
  } {
    const { engineered, report, stats } = preprocessReadings(rawRows);
    if (engineered.length === 0) {
      return { preprocessing: report, results: [] };
    }

    // Train a dataset-adaptive Isolation Forest when >= 16 rows are available, else use baseline forest
    let datasetForest: IsolationForest | undefined;
    let datasetStats: FeatureStats | undefined;

    if (engineered.length >= 16) {
      datasetForest = new IsolationForest(64, Math.min(128, engineered.length), 77213);
      datasetForest.fit(engineered.map((e) => e.normalizedVector));
      datasetStats = stats;
    }

    const results = engineered.map((item) => ({
      reading: item.reading,
      detection: this.evaluateReading(item, settings, datasetForest, datasetStats),
    }));

    return { preprocessing: report, results };
  }
}

function buildInspectionRecommendations(
  condition: OperatingCondition,
  params: ElectricalParameterKey[]
): string[] {
  const actions: string[] = [];

  if (condition === 'Normal operation') {
    return [
      'Continue standard scheduled electrical monitoring.',
      'Archive current baseline interval for longitudinal drift comparison.',
    ];
  }

  if (condition === 'Overload-like behaviour' || params.includes('current')) {
    actions.push('Inspect connected equipment for unexpected concurrent motor or resistive loads.');
    actions.push('Check for unusual load changes against facility operating schedules.');
  }
  if (condition === 'Voltage deviation' || params.includes('voltage')) {
    actions.push('Review supply feeder voltage stability and transformer tap settings with a qualified technician.');
  }
  if (condition === 'Power factor deviation' || params.includes('powerFactor')) {
    actions.push('Inspect reactive power compensation (capacitor bank switching) and inductive machinery.');
  }
  if (condition === 'Temperature deviation' || params.includes('temperature')) {
    actions.push('Check panel ventilation, ambient cooling, and terminal contact tightness through a qualified professional.');
  }

  actions.push('Compare current readings with historical operating patterns before scheduling maintenance.');
  return Array.from(new Set(actions));
}

export const mlEngine = new PowerLossMLEngine();
