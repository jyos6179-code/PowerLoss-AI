import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  SimulatedAnomalyType,
  generateNextDemoReading,
} from '../services/demoSimulator';
import { mlEngine, preprocessReadings } from '../services/mlEngine';
import {
  loadAlerts,
  loadDatasets,
  loadReadings,
  loadSettings,
  resetAllDemoStorage,
  saveAlerts,
  saveDatasets,
  saveReadings,
  saveSettings,
} from '../services/storageService';
import {
  AlertItem,
  AnomalyDetectionResult,
  AppSettings,
  ElectricalReading,
  UploadedDatasetSummary,
} from '../types/powerloss';

export interface ToastMessage {
  id: string;
  title: string;
  type: 'success' | 'warning' | 'error' | 'info';
}

interface PowerLossContextValue {
  settings: AppSettings;
  updateSettings: (next: AppSettings) => void;
  readings: ElectricalReading[];
  detectionsMap: Map<string, AnomalyDetectionResult>;
  allDetections: AnomalyDetectionResult[];
  latestReading: ElectricalReading;
  previousReading: ElectricalReading;
  latestDetection: AnomalyDetectionResult | null;
  selectedInsightId: string | null;
  setSelectedInsightId: (id: string | null) => void;
  alerts: AlertItem[];
  unreadAlertCount: number;
  markAlertReviewed: (id: string) => void;
  resolveAlert: (id: string) => void;
  markAllAlertsReviewed: () => void;
  isMonitoring: boolean;
  startMonitoring: () => void;
  stopMonitoring: () => void;
  injectSimulatedAnomaly: (type?: SimulatedAnomalyType) => void;
  runBatchDetectionOnReadings: () => AnomalyDetectionResult[];
  datasets: UploadedDatasetSummary[];
  addDataset: (ds: UploadedDatasetSummary) => void;
  activeDatasetId: string | null;
  setActiveDatasetId: (id: string | null) => void;
  resetDemoData: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (title: string, type?: ToastMessage['type']) => void;
}

export const PowerLossContext = createContext<PowerLossContextValue | null>(null);

export const PowerLossProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [readings, setReadings] = useState<ElectricalReading[]>(() => loadReadings());
  const [alerts, setAlerts] = useState<AlertItem[]>(() => loadAlerts());
  const [datasets, setDatasets] = useState<UploadedDatasetSummary[]>(() => loadDatasets());
  const [activeDatasetId, setActiveDatasetId] = useState<string | null>(() => {
    const loaded = loadDatasets();
    return loaded[0]?.id ?? null;
  });
  const [selectedInsightId, setSelectedInsightId] = useState<string | null>(null);
  const [isMonitoring, setIsMonitoring] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const tickRef = useRef(0);
  const alertCounterRef = useRef(1045);

  // Sync HTML .dark class with settings.theme
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const notify = useCallback(
    (title: string, type: ToastMessage['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateSettings = useCallback(
    (next: AppSettings) => {
      setSettings(next);
      saveSettings(next);
      notify('Settings saved and persisted locally.', 'success');
    },
    [notify]
  );

  // Evaluate readings through real TypeScript ML Engine
  const { detectionsMap, allDetections } = useMemo(() => {
    const { engineered } = preprocessReadings(readings);
    const map = new Map<string, AnomalyDetectionResult>();
    const list: AnomalyDetectionResult[] = [];
    for (const item of engineered) {
      const result = mlEngine.evaluateReading(item, settings);
      map.set(item.reading.id, result);
      list.push(result);
    }
    return { detectionsMap: map, allDetections: list };
  }, [readings, settings]);

  const latestReading = readings[readings.length - 1];
  const previousReading =
    readings.length > 1 ? readings[readings.length - 2] : readings[0];
  const latestDetection =
    (latestReading ? detectionsMap.get(latestReading.id) : null) ?? null;

  const maybeCreateAlertFromDetection = useCallback(
    (reading: ElectricalReading, detection: AnomalyDetectionResult) => {
      if (!detection.isAnomaly || !settings.alertPreferences.autoGenerateAlerts) {
        return;
      }
      if (
        detection.severity === 'Critical' &&
        !settings.alertPreferences.enableCriticalAlerts
      ) {
        return;
      }
      if (
        detection.severity === 'Warning' &&
        !settings.alertPreferences.enableWarningAlerts
      ) {
        return;
      }
      if (
        detection.severity === 'Informational' &&
        !settings.alertPreferences.enableInfoAlerts
      ) {
        return;
      }

      alertCounterRef.current += 1;
      const primaryParamKey = detection.detectedParameters[0] ?? 'power';
      const threshold = settings.thresholds[primaryParamKey];
      const observedMap: Record<string, string> = {
        voltage: `${reading.voltage} V`,
        current: `${reading.current} A`,
        power: `${reading.power} kW`,
        energy: `${reading.energy} kWh`,
        powerFactor: `${reading.powerFactor}`,
        temperature: `${reading.temperature} °C`,
      };

      const newAlert: AlertItem = {
        id: `ALT-${alertCounterRef.current}`,
        timestamp: reading.timestamp,
        parameter: threshold.label,
        parameterKey: primaryParamKey,
        observedValue: observedMap[primaryParamKey] || `${reading.power} kW`,
        expectedRange: `${threshold.warningMin} – ${threshold.warningMax} ${threshold.unit}`.trim(),
        severity:
          detection.severity === 'Critical'
            ? 'Critical'
            : detection.severity === 'Warning'
              ? 'Warning'
              : 'Informational',
        status: 'Unread',
        anomalyScore: detection.anomalyScore,
        operatingCondition: detection.operatingCondition,
        explanation: detection.plainLanguageSummary[0] || 'Abnormal multi-parameter deviation detected.',
        suggestedAction:
          detection.recommendedActions[0] ||
          'Inspect connected equipment and compare against baseline.',
        detectionResult: detection,
      };

      setAlerts((prev) => {
        const next = [newAlert, ...prev].slice(0, 100);
        saveAlerts(next);
        return next;
      });
      setSelectedInsightId(reading.id);
      notify(
        `${newAlert.severity} anomaly detected: ${detection.operatingCondition}`,
        newAlert.severity === 'Critical' ? 'error' : 'warning'
      );
    },
    [notify, settings]
  );

  const readingsRef = useRef(readings);
  useEffect(() => {
    readingsRef.current = readings;
  }, [readings]);

  const appendReadingAndEvaluate = useCallback(
    (forcedAnomaly?: SimulatedAnomalyType) => {
      const current = readingsRef.current;
      const last = current[current.length - 1];
      tickRef.current += 1;
      const nextReading = generateNextDemoReading(
        last,
        tickRef.current,
        forcedAnomaly
      );
      const updated = [...current.slice(-119), nextReading];
      readingsRef.current = updated;
      setReadings(updated);
      saveReadings(updated);

      const { engineered } = preprocessReadings(updated.slice(-10));
      const target = engineered[engineered.length - 1];
      if (target) {
        const detection = mlEngine.evaluateReading(target, settings);
        if (detection.isAnomaly) {
          maybeCreateAlertFromDetection(nextReading, detection);
        }
      }
    },
    [maybeCreateAlertFromDetection, settings]
  );

  useEffect(() => {
    if (!isMonitoring) return;
    const interval = setInterval(() => {
      appendReadingAndEvaluate();
    }, Math.max(1000, settings.monitoringIntervalMs));
    return () => clearInterval(interval);
  }, [isMonitoring, settings.monitoringIntervalMs, appendReadingAndEvaluate]);

  const startMonitoring = useCallback(() => {
    setIsMonitoring(true);
    notify('Demo live telemetry monitoring started.', 'success');
  }, [notify]);

  const stopMonitoring = useCallback(() => {
    setIsMonitoring(false);
    notify('Live monitoring paused. Readings frozen.', 'info');
  }, [notify]);

  const injectSimulatedAnomaly = useCallback(
    (type?: SimulatedAnomalyType) => {
      const choices: SimulatedAnomalyType[] = [
        'overload',
        'voltage_sag',
        'pf_drop',
        'thermal_spike',
      ];
      const chosen = type ?? choices[Math.floor(Math.random() * choices.length)];
      appendReadingAndEvaluate(chosen);
    },
    [appendReadingAndEvaluate]
  );

  const runBatchDetectionOnReadings = useCallback(() => {
    const { results } = mlEngine.analyzeDataset(readings, settings);
    const detections = results.map((r) => r.detection);
    const anomalies = results.filter((r) => r.detection.isAnomaly);
    if (anomalies.length > 0) {
      const latestAnom = anomalies[anomalies.length - 1];
      setSelectedInsightId(latestAnom.reading.id);
    }
    notify(
      `Isolation Forest & Random Forest evaluated ${results.length} readings (${anomalies.length} anomalies flagged).`,
      anomalies.length > 0 ? 'warning' : 'success'
    );
    return detections;
  }, [notify, readings, settings]);

  const markAlertReviewed = useCallback((id: string) => {
    setAlerts((prev) => {
      const next = prev.map((a) =>
        a.id === id && a.status === 'Unread'
          ? { ...a, status: 'Reviewed' as const }
          : a
      );
      saveAlerts(next);
      return next;
    });
  }, []);

  const resolveAlert = useCallback(
    (id: string) => {
      setAlerts((prev) => {
        const next = prev.map((a) =>
          a.id === id ? { ...a, status: 'Resolved' as const } : a
        );
        saveAlerts(next);
        return next;
      });
      notify(`Alert ${id} marked as resolved.`, 'success');
    },
    [notify]
  );

  const markAllAlertsReviewed = useCallback(() => {
    setAlerts((prev) => {
      const next = prev.map((a) =>
        a.status === 'Unread' ? { ...a, status: 'Reviewed' as const } : a
      );
      saveAlerts(next);
      return next;
    });
    notify('All unread alerts marked as reviewed.', 'info');
  }, [notify]);

  const addDataset = useCallback(
    (ds: UploadedDatasetSummary) => {
      setDatasets((prev) => {
        const next = [ds, ...prev].slice(0, 5);
        saveDatasets(next);
        return next;
      });
      setActiveDatasetId(ds.id);
      notify(
        `Processed "${ds.fileName}" (${ds.rowCount} rows, ${ds.anomalyCount} anomalies).`,
        'success'
      );
    },
    [notify]
  );

  const resetDemoData = useCallback(() => {
    setIsMonitoring(false);
    const fresh = resetAllDemoStorage();
    setSettings(fresh.settings);
    setAlerts(fresh.alerts);
    setReadings(fresh.readings);
    setDatasets([]);
    setActiveDatasetId(null);
    setSelectedInsightId(null);
    notify('Demo readings, alerts, datasets, and settings reset to defaults.', 'success');
  }, [notify]);

  const unreadAlertCount = useMemo(
    () => alerts.filter((a) => a.status === 'Unread').length,
    [alerts]
  );

  const value: PowerLossContextValue = {
    settings,
    updateSettings,
    readings,
    detectionsMap,
    allDetections,
    latestReading,
    previousReading,
    latestDetection,
    selectedInsightId,
    setSelectedInsightId,
    alerts,
    unreadAlertCount,
    markAlertReviewed,
    resolveAlert,
    markAllAlertsReviewed,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    injectSimulatedAnomaly,
    runBatchDetectionOnReadings,
    datasets,
    addDataset,
    activeDatasetId,
    setActiveDatasetId,
    resetDemoData,
    toasts,
    dismissToast,
    notify,
  };

  return (
    <PowerLossContext.Provider value={value}>
      {children}
    </PowerLossContext.Provider>
  );
};
