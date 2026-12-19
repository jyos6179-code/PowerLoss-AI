export type ElectricalParameterKey =
  | 'voltage'
  | 'current'
  | 'power'
  | 'energy'
  | 'powerFactor'
  | 'temperature';

export interface ParameterThreshold {
  min: number;
  max: number;
  warningMin: number;
  warningMax: number;
  unit: string;
  label: string;
}

export interface ElectricalReading {
  id: string;
  timestamp: string;
  voltage: number;
  current: number;
  power: number;
  energy: number;
  powerFactor: number;
  temperature: number;
  expectedBaselineEnergy?: number;
  source: 'demo' | 'uploaded';
}

export type OperatingCondition =
  | 'Normal operation'
  | 'Overload-like behaviour'
  | 'Voltage deviation'
  | 'Unusual power consumption'
  | 'Temperature deviation'
  | 'Power factor deviation';

export type SeverityLevel = 'Normal' | 'Informational' | 'Warning' | 'Critical';

export interface FeatureContribution {
  feature: string;
  key: ElectricalParameterKey | 'rollingLoad' | 'timeOfDay';
  observedValue: number;
  baselineMean: number;
  zScore: number;
  contributionPct: number;
  direction: 'increase' | 'decrease' | 'neutral';
  explanation: string;
}

export interface AnomalyDetectionResult {
  readingId: string;
  timestamp: string;
  isAnomaly: boolean;
  anomalyLabel: 'Normal' | 'Anomaly';
  anomalyScore: number;
  severity: SeverityLevel;
  operatingCondition: OperatingCondition;
  conditionConfidence: number;
  conditionProbabilities: Record<OperatingCondition, number>;
  detectedParameters: ElectricalParameterKey[];
  featureContributions: FeatureContribution[];
  plainLanguageSummary: string[];
  recommendedActions: string[];
  modelOrigin: 'Trained TypeScript Isolation Forest + Random Forest' | 'Demo Simulation Stream';
  attributionMethod: 'Illustrative Local Feature Attribution (Tree-Split & Z-Score)';
}

export interface AlertItem {
  id: string;
  timestamp: string;
  parameter: string;
  parameterKey?: ElectricalParameterKey;
  observedValue: string;
  expectedRange: string;
  severity: 'Critical' | 'Warning' | 'Informational';
  status: 'Unread' | 'Reviewed' | 'Resolved';
  anomalyScore: number;
  operatingCondition: OperatingCondition;
  explanation: string;
  suggestedAction: string;
  detectionResult?: AnomalyDetectionResult;
}

export interface AppSettings {
  tariffInrPerKwh: number;
  monitoringIntervalMs: number;
  thresholds: Record<ElectricalParameterKey, ParameterThreshold>;
  alertPreferences: {
    enableCriticalAlerts: boolean;
    enableWarningAlerts: boolean;
    enableInfoAlerts: boolean;
    autoGenerateAlerts: boolean;
  };
  theme: 'dark' | 'light';
}

export interface PreprocessingReport {
  totalRows: number;
  validRows: number;
  missingValuesImputed: number;
  invalidRowsRemoved: number;
  normalizedFeatures: string[];
  rollingWindowSize: number;
  extractedTimeFeatures: string[];
}

export interface UploadedRecordResult {
  reading: ElectricalReading;
  detection: AnomalyDetectionResult;
}

export interface UploadedDatasetSummary {
  id: string;
  fileName: string;
  uploadedAt: string;
  rowCount: number;
  anomalyCount: number;
  columns: string[];
  missingParameters: string[];
  preprocessing: PreprocessingReport;
  records: UploadedRecordResult[];
}

export type ReportType =
  | 'Daily Energy Report'
  | 'Weekly Energy Report'
  | 'Monthly Energy Report'
  | 'Anomaly Detection Report'
  | 'Electrical Monitoring Report';
