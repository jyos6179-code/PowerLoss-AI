import React, { useEffect, useState } from 'react';
import {
  Download,
  Moon,
  RotateCcw,
  Save,
  Sun,
} from 'lucide-react';
import { usePowerLoss } from '../hooks/usePowerLoss';
import { exportReadingsCsv } from '../services/reportExport';
import { AppSettings, ElectricalParameterKey } from '../types/powerloss';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetDemoData, readings, detectionsMap, notify } =
    usePowerLoss();

  const [draft, setDraft] = useState<AppSettings>(settings);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(draft);
  };

  const updateThresholdField = (
    key: ElectricalParameterKey,
    field: 'min' | 'warningMin' | 'warningMax' | 'max',
    val: string
  ) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return;
    setDraft((prev) => ({
      ...prev,
      thresholds: {
        ...prev.thresholds,
        [key]: {
          ...prev.thresholds[key],
          [field]: num,
        },
      },
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            System Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure electricity tariff, monitoring interval, demonstration thresholds, alert preferences, and theme.
          </p>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] dark:bg-[#19B9E8] text-white dark:text-[#071426] text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap self-start sm:self-auto"
        >
          <Save className="w-4 h-4" />
          Save Settings
        </button>
      </div>

      {/* Tariff, Interval, Theme & Alert Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Tariff, Sampling & Theme
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Electricity Tariff (₹ / kWh)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                max="100"
                value={draft.tariffInrPerKwh}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    tariffInrPerKwh: Number(e.target.value) || 8,
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Live Monitoring Interval
              </label>
              <select
                value={draft.monitoringIntervalMs}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    monitoringIntervalMs: Number(e.target.value),
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm font-mono text-slate-900 dark:text-white"
              >
                <option value={1500}>1.5 seconds (Fast Demo)</option>
                <option value={2500}>2.5 seconds (Default)</option>
                <option value={5000}>5.0 seconds</option>
                <option value={10000}>10.0 seconds</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Interface Theme
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = { ...draft, theme: 'dark' as const };
                  setDraft(next);
                  updateSettings(next);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  draft.theme === 'dark'
                    ? 'border-[#19B9E8] bg-[#19B9E8]/15 text-[#0284C7] dark:text-[#19B9E8]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Moon className="w-4 h-4" />
                Dark Navy (Industrial)
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = { ...draft, theme: 'light' as const };
                  setDraft(next);
                  updateSettings(next);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  draft.theme === 'light'
                    ? 'border-[#0284C7] bg-[#0284C7]/12 text-[#0284C7]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sun className="w-4 h-4" />
                Light Lab Mode
              </button>
            </div>
          </div>
        </div>

        {/* Alert Preferences */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Alert Preferences
          </h2>

          <div className="space-y-3 text-xs sm:text-sm">
            {(
              [
                ['autoGenerateAlerts', 'Auto-generate alerts when live stream detects anomalies'],
                ['enableCriticalAlerts', 'Enable Critical severity notifications'],
                ['enableWarningAlerts', 'Enable Warning severity notifications'],
                ['enableInfoAlerts', 'Enable Informational severity notifications'],
              ] as const
            ).map(([field, label]) => (
              <label
                key={field}
                className="flex items-center justify-between gap-4 p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800 cursor-pointer"
              >
                <span className="text-slate-700 dark:text-slate-200">{label}</span>
                <input
                  type="checkbox"
                  checked={draft.alertPreferences[field]}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      alertPreferences: {
                        ...p.alertPreferences,
                        [field]: e.target.checked,
                      },
                    }))
                  }
                  className="w-4 h-4 accent-[#19B9E8]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Configurable Parameter Thresholds */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800/80">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Configurable Parameter Thresholds (Demonstration Only)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Adjust warning and critical bounds used for threshold checks alongside Isolation Forest anomaly detection.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1B33] text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Parameter</th>
                <th className="py-3 px-4">Critical Min</th>
                <th className="py-3 px-4">Warning Min</th>
                <th className="py-3 px-4">Warning Max</th>
                <th className="py-3 px-4">Critical Max</th>
                <th className="py-3 px-4">Unit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {(Object.keys(draft.thresholds) as ElectricalParameterKey[]).map(
                (key) => {
                  const t = draft.thresholds[key];
                  return (
                    <tr key={key}>
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                        {t.label}
                      </td>
                      {(['min', 'warningMin', 'warningMax', 'max'] as const).map(
                        (field) => (
                          <td key={field} className="py-2 px-4">
                            <input
                              type="number"
                              step="0.01"
                              value={t[field]}
                              onChange={(e) =>
                                updateThresholdField(key, field, e.target.value)
                              }
                              className="w-24 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] font-mono tabular-nums text-slate-900 dark:text-white"
                            />
                          </td>
                        )
                      )}
                      <td className="py-2.5 px-4 font-mono text-slate-500 dark:text-slate-400">
                        {t.unit || '—'}
                      </td>
                    </tr>
                  );
                }
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Management */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Data Management & Demo Reset
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Export stored readings or restore default baseline readings, alerts, and thresholds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              exportReadingsCsv(readings, detectionsMap, 'powerloss_ai_backup.csv');
              notify('Exported current readings backup CSV.', 'success');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#19B9E8]/50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export Telemetry Backup
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/40 bg-red-500/10 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Demo Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </form>
  );
};
