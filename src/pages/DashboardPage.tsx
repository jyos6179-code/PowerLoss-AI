import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Flame,
  Gauge,
  Play,
  Square,
  Thermometer,
  Zap,
  ZapOff,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MetricCard } from '../components/MetricCard';
import { usePowerLoss } from '../hooks/usePowerLoss';
import {
  evaluateParameterStatus,
  formatDateTime,
  formatTimeShort,
  getStatusClasses,
} from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    settings,
    readings,
    latestReading,
    previousReading,
    allDetections,
    detectionsMap,
    alerts,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    injectSimulatedAnomaly,
    setSelectedInsightId,
  } = usePowerLoss();

  const [chartRange, setChartRange] = useState<'12' | '24' | 'all'>('24');

  const slicedReadings = useMemo(() => {
    if (chartRange === '12') return readings.slice(-12);
    if (chartRange === '24') return readings.slice(-24);
    return readings;
  }, [readings, chartRange]);

  const chartData = useMemo(() => {
    return slicedReadings.map((r) => {
      const det = detectionsMap.get(r.id);
      return {
        id: r.id,
        time: formatTimeShort(r.timestamp),
        power: r.power,
        voltage: r.voltage,
        current: r.current,
        isAnomaly: det?.isAnomaly ?? false,
        severity: det?.severity ?? 'Normal',
        condition: det?.operatingCondition ?? 'Normal operation',
      };
    });
  }, [slicedReadings, detectionsMap]);

  const anomalyStats = useMemo(() => {
    let totalAnomalies = 0;
    let criticalCount = 0;
    let warningCount = 0;
    let normalCount = 0;

    allDetections.forEach((d) => {
      if (d.isAnomaly) {
        totalAnomalies++;
        if (d.severity === 'Critical') criticalCount++;
        else if (d.severity === 'Warning') warningCount++;
      } else {
        normalCount++;
      }
    });

    return { totalAnomalies, criticalCount, warningCount, normalCount };
  }, [allDetections]);

  // Compute System Health based on real unacknowledged alerts and latest detection
  const systemHealth = useMemo(() => {
    const latestDet = detectionsMap.get(latestReading.id);
    const activeCritical = alerts.filter(
      (a) => a.status !== 'Resolved' && a.severity === 'Critical'
    ).length;
    const activeWarning = alerts.filter(
      (a) => a.status !== 'Resolved' && a.severity === 'Warning'
    ).length;

    const rawScore = Math.max(
      35,
      100 -
        activeCritical * 18 -
        activeWarning * 7 -
        (latestDet?.isAnomaly ? 12 : 0)
    );

    const status =
      rawScore >= 85
        ? 'Optimal'
        : rawScore >= 65
          ? 'Attention Needed'
          : 'Degraded';

    return { score: rawScore, status, activeCritical, activeWarning };
  }, [alerts, detectionsMap, latestReading]);

  const recentHistory = (key: keyof typeof latestReading) =>
    readings.slice(-14).map((r) => Number(r[key] ?? 0));

  return (
    <div className="space-y-6">
      {/* Control Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Electrical Monitoring Dashboard
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Sample electrical telemetry and real-time TypeScript Isolation Forest evaluation · Last update{' '}
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              {formatTimeShort(latestReading.timestamp)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => (isMonitoring ? stopMonitoring() : startMonitoring())}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              isMonitoring
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-[#0284C7] dark:bg-[#19B9E8] hover:opacity-90 text-white dark:text-[#071426]'
            }`}
          >
            {isMonitoring ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                STOP MONITORING
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                START MONITORING
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => injectSimulatedAnomaly()}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs sm:text-sm font-medium hover:bg-amber-500/20 transition-colors whitespace-nowrap"
            title="Inject a simulated electrical anomaly for academic demonstration"
          >
            <ZapOff className="w-4 h-4" />
            Simulate Anomaly
          </button>
        </div>
      </div>

      {/* Six Primary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <MetricCard
          title="Voltage"
          value={latestReading.voltage}
          previousValue={previousReading.voltage}
          unit="V"
          precision={1}
          status={evaluateParameterStatus('voltage', latestReading.voltage, settings)}
          history={recentHistory('voltage')}
          icon={<Zap className="w-4 h-4" />}
        />
        <MetricCard
          title="Current"
          value={latestReading.current}
          previousValue={previousReading.current}
          unit="A"
          precision={2}
          status={evaluateParameterStatus('current', latestReading.current, settings)}
          history={recentHistory('current')}
          icon={<Activity className="w-4 h-4" />}
        />
        <MetricCard
          title="Power"
          value={latestReading.power}
          previousValue={previousReading.power}
          unit="kW"
          precision={2}
          status={evaluateParameterStatus('power', latestReading.power, settings)}
          history={recentHistory('power')}
          icon={<Flame className="w-4 h-4" />}
        />
        <MetricCard
          title="Energy"
          value={latestReading.energy}
          previousValue={previousReading.energy}
          unit="kWh"
          precision={2}
          status={evaluateParameterStatus('energy', latestReading.energy, settings)}
          history={recentHistory('energy')}
          icon={<Gauge className="w-4 h-4" />}
        />
        <MetricCard
          title="Power Factor"
          value={latestReading.powerFactor}
          previousValue={previousReading.powerFactor}
          unit=""
          precision={2}
          status={evaluateParameterStatus('powerFactor', latestReading.powerFactor, settings)}
          history={recentHistory('powerFactor')}
          icon={<Activity className="w-4 h-4" />}
        />
        <MetricCard
          title="Temperature"
          value={latestReading.temperature}
          previousValue={previousReading.temperature}
          unit="°C"
          precision={1}
          status={evaluateParameterStatus('temperature', latestReading.temperature, settings)}
          history={recentHistory('temperature')}
          icon={<Thermometer className="w-4 h-4" />}
        />
      </div>

      {/* Main Chart + Anomaly & System Health Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Power Consumption Chart */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                Power Consumption Profile (kW)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Historical & active telemetry · Red markers highlight Isolation Forest anomaly points
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071426] border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
              {(
                [
                  { id: '12', label: 'Last 12' },
                  { id: '24', label: 'Last 24' },
                  { id: 'all', label: 'All Points' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartRange(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    chartRange === tab.id
                      ? 'bg-white dark:bg-[#10233F] text-slate-900 dark:text-[#19B9E8] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 12, left: -8, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="powerGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#19B9E8" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#19B9E8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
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
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  tickLine={false}
                  axisLine={false}
                  unit=" kW"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071426',
                    borderColor: 'rgba(25,185,232,0.35)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    `${Number(value).toFixed(2)} ${name === 'power' ? 'kW' : ''}`,
                    name === 'power' ? 'Active Power' : String(name),
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="power"
                  stroke="#19B9E8"
                  strokeWidth={2.2}
                  fill="url(#powerGrad)"
                  isAnimationActive={false}
                />
                {chartData
                  .filter((d) => d.isAnomaly)
                  .map((d) => (
                    <ReferenceDot
                      key={d.id}
                      x={d.time}
                      y={d.power}
                      r={5}
                      fill="#EF4444"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Anomaly Overview & System Health */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Anomaly Overview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
              Anomaly Detection Overview
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Total Anomalies
                </div>
                <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                  {anomalyStats.totalAnomalies}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-red-500/8 border border-red-500/25">
                <div className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertOctagon className="w-3.5 h-3.5" />
                  Critical Alerts
                </div>
                <div className="mt-1 font-mono tabular-nums text-xl font-bold text-red-600 dark:text-red-400">
                  {anomalyStats.criticalCount}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-amber-500/8 border border-amber-500/25">
                <div className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Warning Alerts
                </div>
                <div className="mt-1 font-mono tabular-nums text-xl font-bold text-amber-600 dark:text-amber-400">
                  {anomalyStats.warningCount}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-emerald-500/8 border border-emerald-500/25">
                <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Normal Readings
                </div>
                <div className="mt-1 font-mono tabular-nums text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {anomalyStats.normalCount}
                </div>
              </div>
            </div>
          </div>

          {/* System Health Indicator */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  System Health Index
                </h2>
                <span
                  className={`text-xs font-semibold ${
                    systemHealth.status === 'Optimal'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : systemHealth.status === 'Attention Needed'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-red-500 dark:text-red-400'
                  }`}
                >
                  {systemHealth.status}
                </span>
              </div>

              <div className="flex items-baseline gap-2 mt-2">
                <span className="font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white">
                  {systemHealth.score}%
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  composite operating stability
                </span>
              </div>

              <div className="mt-3 h-2 w-full rounded-full bg-slate-200 dark:bg-[#071426] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    systemHealth.score >= 85
                      ? 'bg-emerald-500'
                      : systemHealth.score >= 65
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                  }`}
                  style={{ width: `${systemHealth.score}%` }}
                />
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Derived from unresolved critical alerts ({systemHealth.activeCritical}), active warnings ({systemHealth.activeWarning}), and latest Isolation Forest stability.
            </p>
          </div>
        </div>
      </div>

      {/* Recent Alerts Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              Recent Electrical Alerts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Flagged by Isolation Forest and configured parameter thresholds
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/alerts')}
            className="text-xs font-semibold text-[#0284C7] dark:text-[#19B9E8] hover:underline whitespace-nowrap"
          >
            Manage All Alerts
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0B1B33]">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Parameter</th>
                <th className="py-3 px-4">Observed Value</th>
                <th className="py-3 px-4">Expected Range</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs sm:text-sm">
              {alerts.slice(0, 6).map((alert) => {
                const sevStyle = getStatusClasses(alert.severity);
                return (
                  <tr
                    key={alert.id}
                    className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatDateTime(alert.timestamp)}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {alert.parameter}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {alert.observedValue}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {alert.expectedRange}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`font-semibold text-xs ${sevStyle.text}`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                      {alert.status}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          if (alert.detectionResult) {
                            setSelectedInsightId(alert.detectionResult.readingId);
                            navigate('/explainable-ai');
                          } else {
                            navigate('/alerts');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#0284C7] dark:text-[#19B9E8] hover:bg-[#19B9E8]/10 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View details
                      </button>
                    </td>
                  </tr>
                );
              })}
              {alerts.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No alerts recorded yet. Start monitoring or simulate an anomaly to generate alerts.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
