import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileSpreadsheet,
  FileText,
  Home,
  Info,
  LayoutDashboard,
  Menu,
  Settings as SettingsIcon,
  User,
  X,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { usePowerLoss } from '../hooks/usePowerLoss';
import { formatTimeShort } from '../utils/formatters';
import { PowerLossLogo } from './Logo';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const {
    isMonitoring,
    unreadAlertCount,
    alerts,
    toasts,
    dismissToast,
    latestDetection,
  } = usePowerLoss();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const navItems: NavItem[] = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/monitoring', label: 'Live Monitoring', icon: Activity },
    { to: '/anomaly-detection', label: 'Anomaly Detection', icon: Cpu },
    { to: '/explainable-ai', label: 'AI Insights', icon: BrainCircuit },
    { to: '/analytics', label: 'Energy Analytics', icon: BarChart3 },
    { to: '/upload', label: 'Dataset Upload', icon: FileSpreadsheet },
    {
      to: '/alerts',
      label: 'Alerts',
      icon: AlertTriangle,
      badge: unreadAlertCount,
    },
    { to: '/reports', label: 'Reports', icon: FileText },
    { to: '/settings', label: 'Settings', icon: SettingsIcon },
    { to: '/about', label: 'About Project', icon: Info },
  ];

  const currentPageLabel =
    navItems.find((item) => item.to === location.pathname)?.label || 'Dashboard';

  const systemStatusText = isMonitoring
    ? latestDetection?.severity === 'Critical'
      ? 'Critical Anomaly Flagged'
      : latestDetection?.severity === 'Warning'
        ? 'Warning Condition'
        : 'Live Demo Active'
    : 'Standby · Demo Ready';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#071426] text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B1B33] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80">
          <NavLink to="/" className="focus:outline-none">
            <PowerLossLogo collapsed={collapsed} size="md" />
          </NavLink>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `group flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0284C7]/12 dark:bg-[#19B9E8]/15 text-[#0284C7] dark:text-[#19B9E8] border border-[#0284C7]/25 dark:border-[#19B9E8]/30'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 border border-transparent'
                  }`
                }
                title={collapsed ? item.label : undefined}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!collapsed && item.badge !== undefined && item.badge > 0 && (
                  <span className="font-mono tabular-nums text-xs font-semibold px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 dark:text-red-400">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="p-3 m-3 rounded-lg bg-slate-100 dark:bg-[#10233F] border border-slate-200 dark:border-slate-700/60 text-xs">
            <div className="font-medium text-slate-900 dark:text-slate-100 mb-1">
              Academic Demo Mode
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Simulated telemetry active. Uploaded CSV files run through the TypeScript Isolation Forest & Random Forest pipeline.
            </p>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#071426]/90 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
                PowerLoss AI
              </span>
              <span className="hidden sm:inline text-slate-400 dark:text-slate-600">/</span>
              <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {currentPageLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            {/* Live Telemetry Status Indicator */}
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  isMonitoring
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-slate-400 dark:bg-slate-500'
                }`}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{systemStatusText}</span>
              <span className="text-slate-400 dark:text-slate-600">·</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {clock.toLocaleDateString([], {
                  month: 'short',
                  day: '2-digit',
                  year: 'numeric',
                })}{' '}
                {clock.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#10233F] text-slate-700 dark:text-slate-200 hover:border-[#19B9E8]/50 transition-colors"
                aria-label="Open alert notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadAlertCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                    {unreadAlertCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10233F] shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-700/70">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Recent Alerts ({unreadAlertCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/alerts');
                      }}
                      className="text-xs text-[#0284C7] dark:text-[#19B9E8] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {alerts.slice(0, 4).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('/alerts');
                        }}
                        className="w-full text-left p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={`font-semibold ${
                              a.severity === 'Critical'
                                ? 'text-red-500 dark:text-red-400'
                                : a.severity === 'Warning'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-sky-600 dark:text-[#19B9E8]'
                            }`}
                          >
                            {a.severity} · {a.parameter}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {formatTimeShort(a.timestamp)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                          {a.observedValue} — {a.operatingCondition}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#10233F] hover:border-[#19B9E8]/50 transition-colors"
                aria-label="Open operator profile menu"
              >
                <div className="w-6 h-6 rounded-md bg-[#19B9E8]/20 text-[#0284C7] dark:text-[#19B9E8] flex items-center justify-center">
                  <User className="w-3.5 h-3.5" />
                </div>
                <span className="hidden sm:inline text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  AIML Evaluator
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10233F] shadow-xl p-3 z-50">
                  <div className="pb-2 mb-2 border-b border-slate-200 dark:border-slate-700/70">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      Academic Project Evaluator
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      SIT Mangalore · Dept. of AIML
                    </div>
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
                    >
                      System Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/about');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
                    >
                      About PowerLoss AI
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Visible Demo Data Banner */}
        <div className="px-4 lg:px-6 py-2 border-b border-amber-500/25 bg-amber-500/8 dark:bg-amber-500/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-medium">
            <span className="font-mono font-semibold tracking-tight">
              DEMO DATA – NOT CONNECTED TO PHYSICAL SENSORS
            </span>
            <span className="hidden sm:inline text-amber-700/70 dark:text-amber-300/70">·</span>
            <span className="hidden sm:inline text-amber-700 dark:text-amber-200/80">
              Live telemetry is simulated for demonstration; CSV uploads run local TypeScript ML inference.
            </span>
          </div>
          <NavLink
            to="/upload"
            className="text-xs font-medium text-[#0284C7] dark:text-[#19B9E8] hover:underline whitespace-nowrap"
          >
            Analyze CSV Dataset
          </NavLink>
        </div>

        {/* Main Page Body */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-lg text-xs font-medium backdrop-blur-md ${
                t.type === 'error'
                  ? 'bg-red-950/95 border-red-500/50 text-red-100'
                  : t.type === 'warning'
                    ? 'bg-amber-950/95 border-amber-500/50 text-amber-100'
                    : t.type === 'success'
                      ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-100'
                      : 'bg-[#10233F]/95 border-[#19B9E8]/50 text-slate-100'
              }`}
            >
              <span>{t.title}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-white/70 hover:text-white shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
