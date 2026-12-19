import {
  AppSettings,
  ElectricalParameterKey,
  SeverityLevel,
} from '../types/powerloss';

export function formatTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatInr(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return 'Insufficient baseline data';
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function evaluateParameterStatus(
  key: ElectricalParameterKey,
  value: number,
  settings: AppSettings
): 'Normal' | 'Warning' | 'Critical' {
  const t = settings.thresholds[key];
  if (value < t.min || value > t.max) return 'Critical';
  if (value < t.warningMin || value > t.warningMax) return 'Warning';
  return 'Normal';
}

export function getStatusClasses(status: SeverityLevel | 'Normal' | 'Warning' | 'Critical') {
  switch (status) {
    case 'Critical':
      return {
        text: 'text-red-500 dark:text-red-400',
        bgSoft: 'bg-red-500/10 border-red-500/30',
        dot: 'bg-red-500',
      };
    case 'Warning':
      return {
        text: 'text-amber-600 dark:text-amber-400',
        bgSoft: 'bg-amber-500/10 border-amber-500/30',
        dot: 'bg-amber-500',
      };
    case 'Informational':
      return {
        text: 'text-sky-600 dark:text-[#19B9E8]',
        bgSoft: 'bg-[#19B9E8]/10 border-[#19B9E8]/30',
        dot: 'bg-[#19B9E8]',
      };
    default:
      return {
        text: 'text-emerald-600 dark:text-emerald-400',
        bgSoft: 'bg-emerald-500/10 border-emerald-500/30',
        dot: 'bg-emerald-500',
      };
  }
}
