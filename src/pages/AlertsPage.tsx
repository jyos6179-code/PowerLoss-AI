import React, { useMemo, useState } from 'react';
import {
  BrainCircuit,
  CheckCheck,
  CheckCircle2,
  Eye,
  Search,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePowerLoss } from '../hooks/usePowerLoss';
import { AlertItem } from '../types/powerloss';
import { formatDateTime, getStatusClasses } from '../utils/formatters';

export const AlertsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    alerts,
    unreadAlertCount,
    markAlertReviewed,
    resolveAlert,
    markAllAlertsReviewed,
    setSelectedInsightId,
  } = usePowerLoss();

  const [severityFilter, setSeverityFilter] = useState<
    'All' | 'Critical' | 'Warning' | 'Informational'
  >('All');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Unread' | 'Reviewed' | 'Resolved'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailAlert, setDetailAlert] = useState<AlertItem | null>(null);

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((a) => {
      if (severityFilter !== 'All' && a.severity !== severityFilter) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (
        q &&
        !(
          a.id.toLowerCase().includes(q) ||
          a.parameter.toLowerCase().includes(q) ||
          a.operatingCondition.toLowerCase().includes(q) ||
          a.explanation.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });
  }, [alerts, severityFilter, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Alert Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {unreadAlertCount} unread alerts · Filter, inspect explanations, and track resolution workflow.
          </p>
        </div>

        <button
          type="button"
          onClick={markAllAlertsReviewed}
          disabled={unreadAlertCount === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-[#19B9E8]/50 disabled:opacity-45 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <CheckCheck className="w-4 h-4 text-[#0284C7] dark:text-[#19B9E8]" />
          Mark All Reviewed
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071426] border border-slate-200 dark:border-slate-800">
            {(['All', 'Critical', 'Warning', 'Informational'] as const).map(
              (sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    severityFilter === sev
                      ? 'bg-white dark:bg-[#10233F] text-slate-900 dark:text-[#19B9E8] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {sev}
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071426] border border-slate-200 dark:border-slate-800">
            {(['All', 'Unread', 'Reviewed', 'Resolved'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white dark:bg-[#10233F] text-slate-900 dark:text-[#19B9E8] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alert ID, parameter, condition..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#19B9E8]"
          />
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-3">
        {filteredAlerts.map((alert) => {
          const sev = getStatusClasses(alert.severity);
          return (
            <div
              key={alert.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {alert.id}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className={`font-semibold ${sev.text}`}>
                    {alert.severity}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatDateTime(alert.timestamp)}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span
                    className={`font-medium ${
                      alert.status === 'Unread'
                        ? 'text-red-500 dark:text-red-400'
                        : alert.status === 'Reviewed'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {alert.status}
                  </span>
                </div>

                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {alert.parameter}:{' '}
                  <span className="font-mono tabular-nums">{alert.observedValue}</span>{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    (Expected {alert.expectedRange} · Anomaly Score{' '}
                    <span className="font-mono">{alert.anomalyScore.toFixed(2)}</span>)
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {alert.explanation}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    markAlertReviewed(alert.id);
                    setDetailAlert(alert);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#19B9E8]/50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Explanation
                </button>
                {alert.status === 'Unread' && (
                  <button
                    type="button"
                    onClick={() => markAlertReviewed(alert.id)}
                    className="px-3 py-1.5 rounded-lg border border-[#19B9E8]/40 bg-[#19B9E8]/10 text-xs font-medium text-[#0284C7] dark:text-[#19B9E8] hover:bg-[#19B9E8]/20 transition-colors"
                  >
                    Mark Reviewed
                  </button>
                )}
                {alert.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => resolveAlert(alert.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Resolve
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {filteredAlerts.length === 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10233F] p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No alerts match the selected filters.
          </div>
        )}
      </div>

      {/* Detailed Alert Explanation Modal */}
      {detailAlert && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10233F] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-[#0284C7] dark:text-[#19B9E8]">
                  {detailAlert.id} · {detailAlert.severity}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {detailAlert.operatingCondition}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailAlert(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400">Observed Value</div>
                <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {detailAlert.observedValue}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400">Expected Range</div>
                <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {detailAlert.expectedRange}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-slate-900 dark:text-white">
                AI Explanation
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {detailAlert.explanation}
              </p>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-slate-900 dark:text-white">
                Suggested Inspection Action
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {detailAlert.suggestedAction}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              {detailAlert.detectionResult && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedInsightId(detailAlert.detectionResult!.readingId);
                    setDetailAlert(null);
                    navigate('/explainable-ai');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#19B9E8]/40 bg-[#19B9E8]/10 text-xs font-semibold text-[#0284C7] dark:text-[#19B9E8]"
                >
                  <BrainCircuit className="w-3.5 h-3.5" />
                  Full Feature Attribution
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailAlert(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
