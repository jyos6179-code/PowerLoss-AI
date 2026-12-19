import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePowerLoss } from '../hooks/usePowerLoss';
import {
  buildDailyEnergySeries,
  buildMonthlyEnergySeries,
  buildWeeklyEnergySeries,
  calculateEnergyAnalytics,
} from '../services/energyAnalytics';
import { exportReadingsCsv, exportReportPdf } from '../services/reportExport';
import { ReportType } from '../types/powerloss';
import { formatDateTime, formatInr } from '../utils/formatters';

const REPORT_TYPES: ReportType[] = [
  'Daily Energy Report',
  'Weekly Energy Report',
  'Monthly Energy Report',
  'Anomaly Detection Report',
  'Electrical Monitoring Report',
];

export const ReportsPage: React.FC = () => {
  const {
    settings,
    readings,
    detectionsMap,
    allDetections,
    alerts,
    latestDetection,
    notify,
  } = usePowerLoss();

  const [selectedReport, setSelectedReport] = useState<ReportType>(
    'Daily Energy Report'
  );

  const analytics = useMemo(
    () => calculateEnergyAnalytics(readings, settings.tariffInrPerKwh),
    [readings, settings.tariffInrPerKwh]
  );

  const chartSeries = useMemo(() => {
    if (selectedReport === 'Weekly Energy Report') {
      return buildWeeklyEnergySeries(settings.tariffInrPerKwh);
    }
    if (selectedReport === 'Monthly Energy Report') {
      return buildMonthlyEnergySeries(settings.tariffInrPerKwh);
    }
    return buildDailyEnergySeries(settings.tariffInrPerKwh);
  }, [selectedReport, settings.tariffInrPerKwh]);

  const anomalyList = useMemo(
    () => allDetections.filter((d) => d.isAnomaly),
    [allDetections]
  );

  const handleExportPdf = () => {
    exportReportPdf({
      reportType: selectedReport,
      tariffInrPerKwh: settings.tariffInrPerKwh,
      analytics,
      readings,
      alerts,
      latestDetection,
    });
    notify(`Exported "${selectedReport}" as PDF.`, 'success');
  };

  const handleExportCsv = () => {
    const slug = selectedReport.toLowerCase().replace(/\s+/g, '_');
    exportReadingsCsv(readings, detectionsMap, `powerloss_ai_${slug}.csv`);
    notify(`Exported "${selectedReport}" telemetry as CSV.`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Engineering Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Generate structured energy, anomaly, and electrical monitoring reports with PDF & CSV export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-[#19B9E8]/50 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0284C7] dark:bg-[#19B9E8] text-white dark:text-[#071426] text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setSelectedReport(type)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              selectedReport === type
                ? 'border-[#19B9E8] bg-[#19B9E8]/15 text-[#0284C7] dark:text-[#19B9E8]'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10233F] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Formatted Report Sheet */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-6 sm:p-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#19B9E8]/15 border border-[#19B9E8]/35 flex items-center justify-center text-[#0284C7] dark:text-[#19B9E8] shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-mono text-[#0284C7] dark:text-[#19B9E8]">
                PowerLoss AI Formal Summary
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {selectedReport}
              </h2>
            </div>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 sm:text-right">
            <div>Generated: {formatDateTime(new Date().toISOString())}</div>
            <div>Tariff: ₹{settings.tariffInrPerKwh.toFixed(2)} / kWh</div>
          </div>
        </div>

        {/* Summary Statistics */}
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-3">
            1. Summary Statistics
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Observed Energy
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-1">
                {analytics.totalObservedKwh !== null
                  ? `${analytics.totalObservedKwh.toFixed(2)} kWh`
                  : 'Insufficient baseline data'}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Estimated Excess Energy
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-amber-600 dark:text-amber-400 mt-1">
                {analytics.excessEnergyKwh !== null
                  ? `${analytics.excessEnergyKwh.toFixed(2)} kWh`
                  : 'Insufficient baseline data'}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Estimated Excess Cost
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-red-500 dark:text-red-400 mt-1">
                {formatInr(analytics.estimatedExcessCostInr)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Anomalies Detected
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-1">
                {anomalyList.length} / {allDetections.length}
              </div>
            </div>
          </div>
        </div>

        {/* Energy Chart */}
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-3">
            2. Energy Consumption & Excess Breakdown
          </h3>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartSeries} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} unit=" kWh" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071426',
                    borderColor: 'rgba(25,185,232,0.35)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Bar dataKey="normalKwh" name="Normal Baseline (kWh)" stackId="a" fill="#19B9E8" />
                <Bar dataKey="excessKwh" name="Excess Energy (kWh)" stackId="a" fill="#F59E0B" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detected Anomalies & AI Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-3">
              3. Detected Anomalies ({anomalyList.length})
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {anomalyList.slice(-5).reverse().map((det) => (
                <div
                  key={det.readingId}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1B33] text-xs"
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-slate-900 dark:text-white">
                      {det.operatingCondition}
                    </span>
                    <span className="font-mono text-red-500 dark:text-red-400">
                      Score {det.anomalyScore.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                    {formatDateTime(det.timestamp)} · {det.severity}
                  </div>
                </div>
              ))}
              {anomalyList.length === 0 && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  No anomalies recorded in current window.
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-3">
              4. AI Insights & Recommended Follow-Up
            </h3>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1B33] space-y-2 text-xs text-slate-700 dark:text-slate-300">
              {latestDetection?.plainLanguageSummary.map((line, i) => (
                <p key={i}>• {line}</p>
              ))}
              {latestDetection?.recommendedActions.slice(0, 2).map((act, i) => (
                <p key={`act-${i}`} className="text-[#0284C7] dark:text-[#19B9E8]">
                  → {act}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
          Note: All figures in demo stream are simulated for academic demonstration. PowerLoss AI does not replace certified electrical protection equipment or professional fault diagnosis.
        </div>
      </div>
    </div>
  );
};
