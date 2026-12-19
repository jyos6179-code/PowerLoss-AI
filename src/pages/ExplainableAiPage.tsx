import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Info,
  SearchCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePowerLoss } from '../hooks/usePowerLoss';
import { formatDateTime, getStatusClasses } from '../utils/formatters';

export const ExplainableAiPage: React.FC = () => {
  const {
    readings,
    allDetections,
    detectionsMap,
    selectedInsightId,
    setSelectedInsightId,
  } = usePowerLoss();

  const anomalyRecords = useMemo(
    () => allDetections.filter((d) => d.isAnomaly),
    [allDetections]
  );

  const activeDetection = useMemo(() => {
    if (selectedInsightId) {
      const found = detectionsMap.get(selectedInsightId);
      if (found) return found;
    }
    if (anomalyRecords.length > 0) {
      return anomalyRecords[anomalyRecords.length - 1];
    }
    return allDetections[allDetections.length - 1] ?? null;
  }, [selectedInsightId, detectionsMap, anomalyRecords, allDetections]);

  const activeReading = useMemo(
    () => readings.find((r) => r.id === activeDetection?.readingId) ?? readings[readings.length - 1],
    [readings, activeDetection]
  );

  if (!activeDetection || !activeReading) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10233F] p-8 text-center">
        No electrical readings available for explanation yet.
      </div>
    );
  }

  const importanceData = activeDetection.featureContributions.slice(0, 6).map((fc) => ({
    name: fc.feature.replace(' (V)', '').replace(' (A)', '').replace(' (kW)', '').replace(' (°C)', ''),
    contribution: fc.contributionPct,
    zScore: fc.zScore,
    direction: fc.direction,
  }));

  const comparisonData = activeDetection.featureContributions
    .filter((fc) => fc.key !== 'rollingLoad' && fc.key !== 'timeOfDay' && fc.key !== 'energy')
    .map((fc) => ({
      parameter: fc.feature,
      observed: fc.observedValue,
      baseline: fc.baselineMean,
    }));

  const sevClasses = getStatusClasses(activeDetection.severity);

  return (
    <div className="space-y-6">
      {/* Header & Record Selector */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Explainable AI Insights
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Transparent attribution showing why an observation deviated from its learned operating baseline.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label
            htmlFor="xai-record-select"
            className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
          >
            Inspect Reading:
          </label>
          <select
            id="xai-record-select"
            value={activeDetection.readingId}
            onChange={(e) => setSelectedInsightId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs font-mono text-slate-900 dark:text-slate-100 max-w-xs"
          >
            {[...allDetections].reverse().slice(0, 25).map((det) => (
              <option key={det.readingId} value={det.readingId}>
                {formatDateTime(det.timestamp)} · {det.anomalyLabel} ({det.anomalyScore.toFixed(2)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transparency Note */}
      <div className="rounded-xl border border-sky-500/30 bg-sky-500/8 p-4 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-200">
        <Info className="w-4 h-4 text-[#0284C7] dark:text-[#19B9E8] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Attribution Method:</span>{' '}
          {activeDetection.attributionMethod}. These are illustrative local feature-contribution scores computed from Isolation Forest tree-split depths and standardized baseline z-scores (not Python TreeSHAP values).
        </div>
      </div>

      {/* AI Detection Summary + Plain-Language Explanation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className={`w-5 h-5 ${sevClasses.text}`} />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                AI DETECTION: {activeDetection.isAnomaly ? activeDetection.operatingCondition : 'Normal Operating Baseline'}
              </h2>
            </div>
            <span className={`text-xs font-semibold ${sevClasses.text}`}>
              {activeDetection.severity} · Score {activeDetection.anomalyScore.toFixed(3)}
            </span>
          </div>

          <div className="space-y-2 pt-1">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Plain-Language Explanation
            </div>
            <ul className="space-y-2">
              {activeDetection.plainLanguageSummary.map((line, i) => (
                <li
                  key={i}
                  className="text-sm text-slate-700 dark:text-slate-200 flex items-start gap-2.5"
                >
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#19B9E8] shrink-0" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
              Top Contributing Parameters
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {activeDetection.featureContributions.slice(0, 3).map((fc) => (
                <div
                  key={fc.feature}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {fc.feature}
                  </div>
                  <div className="mt-1 font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                    {fc.contributionPct}% weight
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                    Obs {fc.observedValue} vs Base {fc.baselineMean}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* What should be inspected? */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <SearchCheck className="w-5 h-5 text-[#0284C7] dark:text-[#19B9E8]" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                What should be inspected?
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Guided engineering checks based on the flagged parameters and operating condition:
            </p>
            <ul className="space-y-2.5 pt-1">
              {[
                ...activeDetection.recommendedActions,
                'Review electrical connections through a qualified professional.',
              ]
                .slice(0, 4)
                .map((act, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200"
                  >
                    <CheckSquare className="w-4 h-4 text-[#0284C7] dark:text-[#19B9E8] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{act}</span>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Feature Contribution & Baseline Comparison Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Horizontal Feature Importance Chart */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Horizontal Feature Contribution (%)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Relative weight of each parameter in separating this reading from baseline
          </p>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={importanceData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.14)"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  unit="%"
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071426',
                    borderColor: 'rgba(25,185,232,0.35)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                  formatter={(v: unknown) => [`${v}%`, 'Contribution']}
                />
                <Bar dataKey="contribution" radius={[0, 4, 4, 0]}>
                  {importanceData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        Math.abs(entry.zScore) >= 1.8
                          ? '#EF4444'
                          : Math.abs(entry.zScore) >= 1.0
                            ? '#F59E0B'
                            : '#19B9E8'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Normal vs Abnormal Reading Comparison Chart */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Observed Reading vs Learned Baseline Mean
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Direct comparison of current parameter values against historical normal baseline
          </p>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonData}
                margin={{ top: 8, right: 16, left: -10, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.14)"
                  vertical={false}
                />
                <XAxis
                  dataKey="parameter"
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071426',
                    borderColor: 'rgba(25,185,232,0.35)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="baseline" name="Learned Baseline" fill="#334155" radius={[4, 4, 0, 0]} />
                <Bar dataKey="observed" name="Observed Reading" fill="#19B9E8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Feature Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800/80">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Parameter Attribution Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1B33] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Feature</th>
                <th className="py-3 px-4 text-right">Observed</th>
                <th className="py-3 px-4 text-right">Baseline Mean</th>
                <th className="py-3 px-4 text-right">Z-Score</th>
                <th className="py-3 px-4 text-right">Weight</th>
                <th className="py-3 px-4">Engineering Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {activeDetection.featureContributions.map((fc) => (
                <tr key={fc.feature}>
                  <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                    {fc.feature}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {fc.observedValue}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {fc.baselineMean}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                      Math.abs(fc.zScore) >= 1.8
                        ? 'text-red-500 dark:text-red-400'
                        : Math.abs(fc.zScore) >= 1.0
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {fc.zScore >= 0 ? '+' : ''}
                    {fc.zScore.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0284C7] dark:text-[#19B9E8]">
                    {fc.contributionPct}%
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                    {fc.explanation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
