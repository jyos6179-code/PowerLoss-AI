import React, { useMemo, useState } from 'react';
import {
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePowerLoss } from '../hooks/usePowerLoss';
import { mlEngine, preprocessReadings } from '../services/mlEngine';
import { AnomalyDetectionResult, OperatingCondition } from '../types/powerloss';
import { formatDateTime, getStatusClasses } from '../utils/formatters';

export const AnomalyDetectionPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    settings,
    readings,
    datasets,
    activeDatasetId,
    setSelectedInsightId,
    notify,
  } = usePowerLoss();

  const [dataSource, setDataSource] = useState<'live' | 'dataset'>('live');
  const [hasRunManual, setHasRunManual] = useState(false);
  const [selectedRecordIndex, setSelectedRecordIndex] = useState<number | null>(null);

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) ?? datasets[0] ?? null,
    [datasets, activeDatasetId]
  );

  // Run real preprocessing + Isolation Forest + Random Forest pipeline
  const pipelineOutput = useMemo(() => {
    if (dataSource === 'dataset' && activeDataset) {
      const raw = activeDataset.records.map((r) => r.reading);
      return mlEngine.analyzeDataset(raw, settings);
    }
    const { report } = preprocessReadings(readings);
    const { results } = mlEngine.analyzeDataset(readings, settings);
    return { preprocessing: report, results };
  }, [dataSource, activeDataset, readings, settings]);

  const evaluatedRecords = pipelineOutput.results;
  const anomaliesOnly = evaluatedRecords.filter((r) => r.detection.isAnomaly);

  // Default to the latest anomaly (if any) or the latest record
  const defaultIdx = useMemo(() => {
    if (evaluatedRecords.length === 0) return -1;
    for (let i = evaluatedRecords.length - 1; i >= 0; i--) {
      if (evaluatedRecords[i].detection.isAnomaly) return i;
    }
    return evaluatedRecords.length - 1;
  }, [evaluatedRecords]);

  const activeIdx =
    selectedRecordIndex !== null && evaluatedRecords[selectedRecordIndex]
      ? selectedRecordIndex
      : defaultIdx;

  const activeItem = activeIdx >= 0 ? evaluatedRecords[activeIdx] : null;
  const activeDetection: AnomalyDetectionResult | null =
    activeItem?.detection ?? null;

  const handleRunDetection = () => {
    setHasRunManual(true);
    setSelectedRecordIndex(null);
    if (activeItem) {
      setSelectedInsightId(activeItem.reading.id);
    }
    notify(
      `ML Pipeline executed on ${evaluatedRecords.length} records: ${anomaliesOnly.length} anomalies detected by Isolation Forest.`,
      anomaliesOnly.length > 0 ? 'warning' : 'success'
    );
  };

  const probabilityChartData = useMemo(() => {
    if (!activeDetection) return [];
    return (
      Object.entries(activeDetection.conditionProbabilities) as Array<
        [OperatingCondition, number]
      >
    ).map(([condition, prob]) => ({
      condition: condition.replace(' behaviour', '').replace(' deviation', ' dev.'),
      fullCondition: condition,
      probability: Number((prob * 100).toFixed(1)),
    }));
  }, [activeDetection]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Machine Learning Anomaly Detection
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Data preprocessing, 64-tree Isolation Forest anomaly scoring, and 25-tree Random Forest condition classification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071426] border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setDataSource('live');
                setSelectedRecordIndex(null);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                dataSource === 'live'
                  ? 'bg-white dark:bg-[#10233F] text-slate-900 dark:text-[#19B9E8] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Demo Stream ({readings.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (!activeDataset) {
                  notify('Upload a CSV dataset first to analyze uploaded records.', 'info');
                  navigate('/upload');
                  return;
                }
                setDataSource('dataset');
                setSelectedRecordIndex(null);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                dataSource === 'dataset'
                  ? 'bg-white dark:bg-[#10233F] text-slate-900 dark:text-[#19B9E8] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Uploaded CSV {activeDataset ? `(${activeDataset.rowCount})` : '(None)'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleRunDetection}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0284C7] dark:bg-[#19B9E8] text-white dark:text-[#071426] text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            RUN ANOMALY DETECTION
          </button>
        </div>
      </div>

      {/* 3-Stage Architecture Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono text-[#0284C7] dark:text-[#19B9E8]">
            <Layers className="w-4 h-4" />
            Stage A · Data Preprocessing
          </div>
          <div className="font-display font-semibold text-slate-900 dark:text-white text-sm">
            Cleaning, Alignment & Rolling Features
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
            <div className="text-slate-500 dark:text-slate-400">
              Valid Rows:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {pipelineOutput.preprocessing.validRows}/{pipelineOutput.preprocessing.totalRows}
              </span>
            </div>
            <div className="text-slate-500 dark:text-slate-400">
              Imputed:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {pipelineOutput.preprocessing.missingValuesImputed}
              </span>
            </div>
            <div className="text-slate-500 dark:text-slate-400">
              Invalid Dropped:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {pipelineOutput.preprocessing.invalidRowsRemoved}
              </span>
            </div>
            <div className="text-slate-500 dark:text-slate-400">
              Rolling Window:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {pipelineOutput.preprocessing.rollingWindowSize} pts
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono text-[#0284C7] dark:text-[#19B9E8]">
            <Cpu className="w-4 h-4" />
            Stage B · Isolation Forest
          </div>
          <div className="font-display font-semibold text-slate-900 dark:text-white text-sm">
            Unsupervised Path-Length Scoring
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            64 binary isolation trees trained on normalized 8-feature vectors (Voltage, Current, Power, Energy, PF, Temp, Rolling Mean & Deviation). Score ≥ 0.62 flags Anomaly.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono text-[#0284C7] dark:text-[#19B9E8]">
            <Sparkles className="w-4 h-4" />
            Stage C · Random Forest Classifier
          </div>
          <div className="font-display font-semibold text-slate-900 dark:text-white text-sm">
            Operating-Condition Categorization
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            25 CART Gini-split trees classify patterns into 6 indicative operating conditions. Categories guide inspection and do not claim conclusive physical fault diagnosis.
          </p>
        </div>
      </div>

      {/* AI Detection Result Card + Class Probability Chart */}
      {activeDetection && activeItem && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Model Origin: {activeDetection.modelOrigin} ·{' '}
                  {dataSource === 'live' ? 'Demo Telemetry Input' : `CSV: ${activeDataset?.fileName}`}
                  {hasRunManual && ' · Fresh Batch Run'}
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Detection Result: {activeDetection.anomalyLabel}
                  </h2>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded border ${
                      getStatusClasses(activeDetection.severity).bgSoft
                    } ${getStatusClasses(activeDetection.severity).text}`}
                  >
                    {activeDetection.severity}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedInsightId(activeItem.reading.id);
                  navigate('/explainable-ai');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#19B9E8]/40 bg-[#19B9E8]/10 text-xs font-semibold text-[#0284C7] dark:text-[#19B9E8] hover:bg-[#19B9E8]/20 transition-colors"
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                Open Explainable AI
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Anomaly Score
                </div>
                <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeDetection.anomalyScore.toFixed(3)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Operating Condition
                </div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white mt-1">
                  {activeDetection.operatingCondition}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  RF Confidence
                </div>
                <div className="font-mono tabular-nums text-lg font-bold text-[#0284C7] dark:text-[#19B9E8] mt-0.5">
                  {(activeDetection.conditionConfidence * 100).toFixed(1)}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Timestamp
                </div>
                <div className="font-mono tabular-nums text-xs text-slate-900 dark:text-white mt-1">
                  {formatDateTime(activeDetection.timestamp)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800/80 text-xs">
              <div>
                <div className="font-semibold text-slate-900 dark:text-white mb-1.5">
                  Detected Parameters
                </div>
                {activeDetection.detectedParameters.length > 0 ? (
                  <p className="text-slate-600 dark:text-slate-300 font-mono">
                    {activeDetection.detectedParameters.join(' · ')}
                  </p>
                ) : (
                  <p className="text-slate-500 dark:text-slate-400">
                    None outside normal operating bounds
                  </p>
                )}
              </div>
              <div>
                <div className="font-semibold text-slate-900 dark:text-white mb-1.5">
                  Recommended Inspection Action
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeDetection.recommendedActions[0]}
                </p>
              </div>
            </div>
          </div>

          {/* Random Forest Class Probabilities */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Random Forest Condition Probabilities
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Vote distribution across 25 CART decision trees (indicative pattern only)
            </p>
            <div className="h-[220px] w-full flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={probabilityChartData}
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
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="condition"
                    width={135}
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
                    formatter={(value: unknown) => [`${value}%`, 'Tree Probability']}
                  />
                  <Bar dataKey="probability" radius={[0, 4, 4, 0]}>
                    {probabilityChartData.map((entry) => (
                      <Cell
                        key={entry.fullCondition}
                        fill={
                          entry.fullCondition === activeDetection.operatingCondition
                            ? '#19B9E8'
                            : '#334155'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Disclaimer note */}
      <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200/90">
        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <span>
          Operating-condition classifications represent statistical pattern similarity learned by the Random Forest model. They do not conclusively diagnose physical electrical faults without qualified inspection.
        </span>
      </div>

      {/* Evaluated Records Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Evaluated Telemetry Records
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any row to inspect its Isolation Forest score, Random Forest classification, and XAI reasoning
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {anomaliesOnly.length} anomalies / {evaluatedRecords.length} total
          </span>
        </div>

        <div className="overflow-x-auto max-h-[380px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 dark:bg-[#0B1B33] z-10">
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Voltage</th>
                <th className="py-3 px-4 text-right">Current</th>
                <th className="py-3 px-4 text-right">Power</th>
                <th className="py-3 px-4 text-right">PF</th>
                <th className="py-3 px-4 text-right">Temp</th>
                <th className="py-3 px-4 text-right">Iso Score</th>
                <th className="py-3 px-4">Result</th>
                <th className="py-3 px-4">Condition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {[...evaluatedRecords].reverse().slice(0, 40).map((item, revIdx) => {
                const origIdx = evaluatedRecords.length - 1 - revIdx;
                const isSelected = origIdx === activeIdx;
                const sevStyle = getStatusClasses(item.detection.severity);

                return (
                  <tr
                    key={item.reading.id}
                    onClick={() => setSelectedRecordIndex(origIdx)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#19B9E8]/12'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatDateTime(item.reading.timestamp)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {item.reading.voltage.toFixed(1)} V
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {item.reading.current.toFixed(2)} A
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {item.reading.power.toFixed(2)} kW
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {item.reading.powerFactor.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {item.reading.temperature.toFixed(1)} °C
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {item.detection.anomalyScore.toFixed(3)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 font-semibold ${sevStyle.text}`}>
                        {item.detection.isAnomaly ? (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {item.detection.anomalyLabel}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {item.detection.operatingCondition}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
