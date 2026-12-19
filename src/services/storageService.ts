import {
  DEFAULT_SETTINGS,
  INITIAL_DEMO_ALERTS,
  createInitialDemoReadings,
} from '../data/mockBaselineData';
import {
  AlertItem,
  AppSettings,
  ElectricalReading,
  UploadedDatasetSummary,
} from '../types/powerloss';

const KEYS = {
  SETTINGS: 'powerloss_ai_settings_v1',
  ALERTS: 'powerloss_ai_alerts_v1',
  READINGS: 'powerloss_ai_readings_v1',
  DATASETS: 'powerloss_ai_datasets_v1',
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      thresholds: {
        ...DEFAULT_SETTINGS.thresholds,
        ...(parsed.thresholds || {}),
      },
      alertPreferences: {
        ...DEFAULT_SETTINGS.alertPreferences,
        ...(parsed.alertPreferences || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadAlerts(): AlertItem[] {
  try {
    const raw = localStorage.getItem(KEYS.ALERTS);
    if (!raw) return INITIAL_DEMO_ALERTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_DEMO_ALERTS;
  } catch {
    return INITIAL_DEMO_ALERTS;
  }
}

export function saveAlerts(alerts: AlertItem[]): void {
  try {
    localStorage.setItem(KEYS.ALERTS, JSON.stringify(alerts.slice(0, 100)));
  } catch {
    // Ignore quota errors
  }
}

export function loadReadings(): ElectricalReading[] {
  try {
    const raw = localStorage.getItem(KEYS.READINGS);
    if (!raw) return createInitialDemoReadings();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : createInitialDemoReadings();
  } catch {
    return createInitialDemoReadings();
  }
}

export function saveReadings(readings: ElectricalReading[]): void {
  try {
    localStorage.setItem(KEYS.READINGS, JSON.stringify(readings.slice(-120)));
  } catch {
    // Ignore quota errors
  }
}

export function loadDatasets(): UploadedDatasetSummary[] {
  try {
    const raw = localStorage.getItem(KEYS.DATASETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDatasets(datasets: UploadedDatasetSummary[]): void {
  try {
    // Keep up to 3 uploaded dataset summaries without blowing localStorage quota
    const trimmed = datasets.slice(0, 3).map((ds) => ({
      ...ds,
      records: ds.records.slice(0, 250),
    }));
    localStorage.setItem(KEYS.DATASETS, JSON.stringify(trimmed));
  } catch {
    // Ignore quota errors
  }
}

export function resetAllDemoStorage(): {
  settings: AppSettings;
  alerts: AlertItem[];
  readings: ElectricalReading[];
} {
  const settings = DEFAULT_SETTINGS;
  const alerts = INITIAL_DEMO_ALERTS;
  const readings = createInitialDemoReadings();
  saveSettings(settings);
  saveAlerts(alerts);
  saveReadings(readings);
  localStorage.removeItem(KEYS.DATASETS);
  return { settings, alerts, readings };
}
