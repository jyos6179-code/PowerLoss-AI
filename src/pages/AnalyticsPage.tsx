import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Coins,
  Info,
  TrendingDown,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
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
import { formatInr } from '../utils/formatters';

export const AnalyticsPage: React.FC = () => {
  const { settings, updateSettings, readings, datasets, activeDatasetId } =
    usePowerLoss();

  const [tariffInput, setTariffInput] = useState<string>(
    String(settings.tariffInrPerKwh)
  );
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>(
    'daily'
  );
  const [sourceMode, setSourceMode] = useState<'demo' | 'uploaded'>('demo');

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) ?? datasets[0] ?? null,
    [datasets, activeDatasetId]
  );

  const selectedReadings = useMemo(() => {
    if (sourceMode === 'uploaded' && activeDataset) {
      return activeDataset.records.map((r) => r.reading);
    }
    return readings;
  }, [sourceMode, activeDataset, readings]);

  const analytics = useMemo(
    () => calculateEnergyAnalytics(selectedReadings, settings.tariffInrPerKwh),
    [selectedReadings, settings.tariffInrPerKwh]
  );

  const dailySeries = useMemo(
    () => buildDailyEnergySeries(settings.tariffInrPerKwh),
    [settings.tariffInrPerKwh]
  );
  const weeklySeries = useMemo(
    () => buildWeeklyEnergySeries(settings.tariffInrPerKwh),
    [settings.tariffInrPerKwh]
  );
  const monthlySeries = useMemo(
    () => buildMonthlyEnergySeries(settings.tariffInrPerKwh),
    [settings.tariffInrPerKwh]
  );

  const activeSeries =
    granularity === 'daily'
      ? dailySeries
      : granularity === 'weekly'
        ? weeklySeries
        : monthlySeries;

  const wastageDistribution = useMemo(
    () => [
      { name: 'Overload Surges', value: 42, color: '#EF4444' },
      { name: 'Low Power Factor Loss', value: 26, color: '#19B9E8' },
      { name: 'Off-Hours Idle Drift', value: 20, color: '#F59E0B' },
      { name: 'Thermal / Line Heating', value: 12, color: '#10B981' },
    ],
    []
  );

  const handleTariffSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(tariffInput);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 100) return;
    updateSettings({ ...settings, tariffInrPerKwh: Number(parsed.toFixed(2)) });
  };

  return (
    <div className="space-y-6">
      {/* Header & Tariff Control */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Energy Wastage Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Transparent excess energy estimation and cost analysis based on baseline comparisons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071426] border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSourceMode('demo')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                sourceMode === 'demo'
                  ? 'bg-white dark:bg-[#10233F] text-slate-900 dark:text-[#19B9E8] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Demo Baseline Stream
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('uploaded')}
              disabled={!activeDataset}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors disabled:opacity-45 ${
                sourceMode === 'uploaded'
                  ? 'bg-white dark:bg-[#10233F] text-slate-900 dark:text-[#19B9E8] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Uploaded CSV {activeDataset ? '' : '(None)'}
            </button>
          </div>

          <form onSubmit={handleTariffSave} className="flex items-center gap-2">
            <label
              htmlFor="tariff-input"
              className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              Tariff (₹/kWh):
            </label>
            <input
              id="tariff-input"
              type="number"
              step="0.1"
              min="0.5"
              max="100"
              value={tariffInput}
              onChange={(e) => setTariffInput(e.target.value)}
              className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs font-mono tabular-nums text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[#0284C7] dark:bg-[#19B9E8] text-white dark:text-[#071426] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Apply
            </button>
          </form>
        </div>
      </div>

      {/* Primary Energy & Cost KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Zap className="w-4 h-4 text-[#0284C7] dark:text-[#19B9E8]" />
            Total Observed Energy
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {analytics.totalObservedKwh !== null
              ? `${analytics.totalObservedKwh.toFixed(2)} kWh`
              : 'Insufficient baseline data'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Est. Total Cost: {formatInr(analytics.estimatedTotalCostInr)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <TrendingDown className="w-4 h-4 text-amber-500" />
            Estimated Excess Energy
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-amber-600 dark:text-amber-400">
            {analytics.excessEnergyKwh !== null
              ? `${analytics.excessEnergyKwh.toFixed(2)} kWh`
              : 'Insufficient baseline data'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {analytics.hasBaseline && analytics.expectedBaselineKwh !== null
              ? `Expected Baseline: ${analytics.expectedBaselineKwh.toFixed(2)} kWh`
              : 'Baseline series required for excess calculation'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Coins className="w-4 h-4 text-red-500" />
            Estimated Excess Cost
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-red-500 dark:text-red-400">
            {formatInr(analytics.estimatedExcessCostInr)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            At ₹{settings.tariffInrPerKwh.toFixed(2)} / kWh tariff
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Calculator className="w-4 h-4 text-emerald-500" />
            Estimated Potential Savings
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatInr(analytics.potentialSavingsInr)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Indicative estimate (not guaranteed savings)
          </div>
        </div>
      </div>

      {/* Transparent Calculation Formula Note */}
      <div className="rounded-xl border border-sky-500/25 bg-sky-500/8 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-200">
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#0284C7] dark:text-[#19B9E8] shrink-0 mt-0.5" />
          <div>
            <strong>Transparent Calculation:</strong> Estimated Excess Energy (kWh) = Observed Energy Consumption − Expected Baseline Energy Consumption. Estimated Excess Cost = Excess Energy × Electricity Tariff (₹{settings.tariffInrPerKwh.toFixed(2)}/kWh).
          </div>
        </div>
        {!analytics.hasBaseline && (
          <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
            Insufficient baseline data in uploaded CSV
          </span>
        )}
      </div>

      {/* Daily / Weekly / Monthly Usage + Normal vs Excess Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                Normal vs Excess Energy Consumption (kWh)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Illustrative periodic profile · Switch between daily, weekly, and monthly views
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071426] border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
              {(
                [
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGranularity(tab.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    granularity === tab.id
                      ? 'bg-white dark:bg-[#10233F] text-slate-900 dark:text-[#19B9E8] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeSeries}
                margin={{ top: 8, right: 16, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.14)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  unit=" kWh"
                />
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
                <Bar
                  dataKey="normalKwh"
                  name="Baseline Normal (kWh)"
                  stackId="a"
                  fill="#19B9E8"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="excessKwh"
                  name="Estimated Excess (kWh)"
                  stackId="a"
                  fill="#F59E0B"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Energy Wastage Distribution */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Estimated Wastage Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
            Illustrative attribution by anomaly category
          </p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={wastageDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {wastageDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071426',
                    borderColor: 'rgba(25,185,232,0.35)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                  formatter={(v: unknown) => [`${v}%`, 'Share']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2 text-xs">
            {wastageDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.name}</span>
                </div>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                  {item.value}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Weekly & Monthly Cost Trend */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
        <div className="mb-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Estimated Monthly Electricity Cost Trend (₹)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Dynamically recalculated using active tariff of ₹{settings.tariffInrPerKwh.toFixed(2)}/kWh
          </p>
        </div>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={monthlySeries}
              margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(148,163,184,0.14)"
                vertical={false}
              />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} unit=" ₹" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#071426',
                  borderColor: 'rgba(25,185,232,0.35)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
                formatter={(val: unknown) => [formatInr(Number(val)), 'Estimated Cost']}
              />
              <Line
                type="monotone"
                dataKey="estimatedCostInr"
                stroke="#10B981"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#10B981' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
