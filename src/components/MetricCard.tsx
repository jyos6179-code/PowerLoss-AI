import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { getStatusClasses } from '../utils/formatters';

interface MetricCardProps {
  title: string;
  value: number;
  previousValue: number;
  unit: string;
  status: 'Normal' | 'Warning' | 'Critical';
  history: number[];
  precision?: number;
  icon: React.ReactNode;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  previousValue,
  unit,
  status,
  history,
  precision = 2,
  icon,
}) => {
  const diff = value - previousValue;
  const pctChange =
    previousValue !== 0 ? (diff / Math.abs(previousValue)) * 100 : 0;
  const classes = getStatusClasses(status);

  const chartData = history.map((v, i) => ({ idx: i, val: v }));
  const strokeColor =
    status === 'Critical'
      ? '#EF4444'
      : status === 'Warning'
        ? '#F59E0B'
        : '#19B9E8';

  const gradId = `spark-${title.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-4 flex flex-col justify-between gap-3 hover:border-[#0284C7]/40 dark:hover:border-[#19B9E8]/40 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="text-[#0284C7] dark:text-[#19B9E8] shrink-0">
              {icon}
            </span>
            <span className="truncate">{title}</span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono tabular-nums text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {value.toFixed(precision)}
            </span>
            {unit && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {unit}
              </span>
            )}
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${classes.text}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${classes.dot}`} aria-hidden="true" />
          {status}
        </span>
      </div>

      <div className="h-11 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.28} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="val"
              stroke={strokeColor}
              strokeWidth={1.8}
              fill={`url(#${gradId})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          Prev: {previousValue.toFixed(precision)} {unit}
        </span>
        <span
          className={`inline-flex items-center gap-0.5 font-mono tabular-nums font-medium ${
            Math.abs(pctChange) < 0.05
              ? 'text-slate-400'
              : pctChange > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {Math.abs(pctChange) < 0.05 ? (
            <Minus className="w-3 h-3" />
          ) : pctChange > 0 ? (
            <ArrowUpRight className="w-3 h-3" />
          ) : (
            <ArrowDownRight className="w-3 h-3" />
          )}
          {pctChange >= 0 ? '+' : ''}
          {pctChange.toFixed(1)}%
        </span>
      </div>
    </div>
  );
};
