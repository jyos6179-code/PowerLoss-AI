import React, { useMemo, useState } from 'react';
import {
  Activity,
  Flame,
  Gauge,
  Info,
  Play,
  SlidersHorizontal,
  Square,
  Thermometer,
  Zap,
  ZapOff,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePowerLoss } from '../hooks/usePowerLoss';
import { ElectricalParameterKey } from '../types/powerloss';
import {
  evaluateParameterStatus,
  formatTimeShort,
  getStatusClasses,
} from '../utils/formatters';

type TimeWindow = '1m' | '5m' | '30m' | '24h';

export const LiveMonitoringPage: React.FC = () => {
  const {
    settings,
    readings,
    latestReading,
    latestDetection,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    injectSimulatedAnomaly,
  } = usePowerLoss();

  const [windowRange, setWindowRange] = useState<TimeWindow>('30m');
  const [selectedParam, setSelectedParam] = useState<'all' | 'voltage' | 'current' | 'power' | 'temperature'>('all');

  const filteredReadings = useMemo(() => {
    const latestMs = Date.parse(latestReading.timestamp);
    const windowMsMap: Record<TimeWindow, number> = {
      '1m': 60 * 1000,
      '5m': 5 * 60 * 1000,
      '30m': 30 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
    };
    const cutoff = latestMs - windowMsMap[windowRange];
    const subset = readings.filter((r) => Date.parse(r.timestamp) >= cutoff);
    return subset.length >= 2 ? subset : readings.slice(-6);
  }, [readings, latestReading.timestamp, windowRange]);

  const chartData = useMemo(
    () =>
      filteredReadings.map((r) => ({
        time: formatTimeShort(r.timestamp),
        voltage: r.voltage,
        current: r.current,
        power: r.power,
        temperature: r.temperature,
        powerFactor: Number((r.powerFactor * 100).toFixed(1)),
      })),
    [filteredReadings]
  );

  const paramCards: Array<{
    key: ElectricalParameterKey;
    label: string;
    value: number;
    precision: number;
    icon: React.ReactNode;
  }> = [
    {
      key: 'voltage',
      label: 'Voltage',
      value: latestReading.voltage,
      precision: 1,
      icon: <Zap className="w-4 h-4" />,
    },
    {
      key: 'current',
      label: 'Current',
      value: latestReading.current,
      precision: 2,
      icon: <Activity className="w-4 h-4" />,
    },
    {
      key: 'power',
      label: 'Active Power',
      value: latestReading.power,
      precision: 2,
      icon: <Flame className="w-4 h-4" />,
    },
    {
      key: 'energy',
      label: 'Energy Consumption',
      value: latestReading.energy,
      precision: 2,
      icon: <Gauge className="w-4 h-4" />,
    },
    {
      key: 'powerFactor',
      label: 'Power Factor',
      value: latestReading.powerFactor,
      precision: 2,
      icon: <Activity className="w-4 h-4" />,
    },
    {
      key: 'temperature',
      label: 'Temperature',
      value: latestReading.temperature,
      precision: 1,
      icon: <Thermometer className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Live Electrical Monitoring
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Continuous simulated telemetry across six electrical parameters · Sampling interval{' '}
            <span className="font-mono tabular-nums">
              {(settings.monitoringIntervalMs / 1000).toFixed(1)}s
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => (isMonitoring ? stopMonitoring() : startMonitoring())}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              isMonitoring
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-[#0284C7] dark:bg-[#19B9E8] hover:opacity-90 text-white dark:text-[#071426]'
            }`}
          >
            {isMonitoring ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                Stop Stream
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Start Stream
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => injectSimulatedAnomaly()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs sm:text-sm font-medium hover:bg-amber-500/20 transition-colors whitespace-nowrap"
          >
            <ZapOff className="w-4 h-4" />
            Inject Anomaly
          </button>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-[#19B9E8]/50 transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Thresholds
          </Link>
        </div>
      </div>

      {/* Parameter Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {paramCards.map((item) => {
          const threshold = settings.thresholds[item.key];
          const status = evaluateParameterStatus(item.key, item.value, settings);
          const classes = getStatusClasses(status);
          const last6 = readings.slice(-6).map((r) => r[item.key]);
          const minVal = Math.min(...last6);
          const maxVal = Math.max(...last6);

          return (
            <div
              key={item.key}
              className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                  <span className="text-[#0284C7] dark:text-[#19B9E8]">
                    {item.icon}
                  </span>
                  {item.label}
                </div>
                <span className={`text-xs font-semibold ${classes.text}`}>
                  {status}
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white">
                  {item.value.toFixed(item.precision)}
                </span>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {threshold.unit}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Demo Normal Range
                  </div>
                  <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200 mt-0.5">
                    {threshold.warningMin} – {threshold.warningMax} {threshold.unit}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-slate-500 dark:text-slate-400">
                    Recent Min / Max
                  </div>
                  <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200 mt-0.5">
                    {minVal.toFixed(item.precision)} / {maxVal.toFixed(item.precision)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Time-Series Graph + System Status Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                Multi-Parameter Time-Series Stream
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing {filteredReadings.length} readings in selected window
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071426] border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { id: '1m', label: 'Last 1 min' },
                    { id: '5m', label: 'Last 5 min' },
                    { id: '30m', label: 'Last 30 min' },
                    { id: '24h', label: 'Last 24 hrs' },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWindowRange(w.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      windowRange === w.id
                        ? 'bg-white dark:bg-[#10233F] text-slate-900 dark:text-[#19B9E8] shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mb-4">
            {(
              [
                { id: 'all', label: 'Power & Current' },
                { id: 'voltage', label: 'Voltage (V)' },
                { id: 'current', label: 'Current (A)' },
                { id: 'power', label: 'Power (kW)' },
                { id: 'temperature', label: 'Temperature (°C)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedParam(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  selectedParam === opt.id
                    ? 'border-[#19B9E8]/60 bg-[#19B9E8]/12 text-[#0284C7] dark:text-[#19B9E8]'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.14)"
                  vertical={false}
                />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  tickLine={false}
                  axisLine={false}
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
                {(selectedParam === 'all' || selectedParam === 'power') && (
                  <Line
                    type="monotone"
                    dataKey="power"
                    name="Power (kW)"
                    stroke="#19B9E8"
                    strokeWidth={2.2}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {(selectedParam === 'all' || selectedParam === 'current') && (
                  <Line
                    type="monotone"
                    dataKey="current"
                    name="Current (A)"
                    stroke="#10B981"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {selectedParam === 'voltage' && (
                  <Line
                    type="monotone"
                    dataKey="voltage"
                    name="Voltage (V)"
                    stroke="#F59E0B"
                    strokeWidth={2.2}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {selectedParam === 'temperature' && (
                  <Line
                    type="monotone"
                    dataKey="temperature"
                    name="Temperature (°C)"
                    stroke="#EF4444"
                    strokeWidth={2.2}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Electrical System Status Panel */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Electrical System Status Panel
            </h2>

            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1B33] space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Telemetry Stream</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {isMonitoring ? 'Streaming Live (Demo)' : 'Paused / Frozen'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Isolation Forest State</span>
                <span
                  className={`font-semibold ${
                    latestDetection?.isAnomaly
                      ? 'text-red-500 dark:text-red-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {latestDetection?.anomalyLabel ?? 'Normal'} (
                  {latestDetection?.anomalyScore.toFixed(2) ?? '0.25'})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Random Forest Class</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {latestDetection?.operatingCondition ?? 'Normal operation'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Apparent Power (kVA)</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {((latestReading.voltage * latestReading.current) / 1000).toFixed(2)} kVA
                </span>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-sky-500/25 bg-sky-500/8 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
            <Info className="w-4 h-4 text-[#0284C7] dark:text-[#19B9E8] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Threshold ranges are configurable for academic demonstration in Settings and do not represent universal IEEE/IEC electrical protection limits.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
