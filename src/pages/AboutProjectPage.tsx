import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  GraduationCap,
  Users,
} from 'lucide-react';
import { PROJECT_INFO } from '../data/mockBaselineData';

const ARCHITECTURE_STAGES = [
  {
    id: 'sensors',
    label: 'Electrical Sensors / CSV Dataset',
    category: 'Input Layer',
    detail:
      'Acquires time-stamped electrical parameters: Voltage (V), Current (A), Power (kW), Energy (kWh), Power Factor, and Temperature (°C) from simulated streams or uploaded CSV logs.',
  },
  {
    id: 'acquisition',
    label: 'Data Acquisition',
    category: 'Ingestion',
    detail:
      'Validates column schemas, aligns ISO timestamps chronologically, and separates demo telemetry from user-uploaded datasets.',
  },
  {
    id: 'preprocessing',
    label: 'Data Preprocessing',
    category: 'Cleaning',
    detail:
      'Handles missing values via column-mean imputation, discards physically invalid negative or out-of-bounds readings, and standardizes feature scales.',
  },
  {
    id: 'features',
    label: 'Feature Engineering',
    category: 'Feature Extraction',
    detail:
      'Derives temporal features (hour of day, day of week) and 5-point rolling power averages and deviations to distinguish gradual demand shifts from abrupt anomalies.',
  },
  {
    id: 'iforest',
    label: 'Isolation Forest',
    category: 'Unsupervised ML',
    detail:
      '64 binary isolation trees compute normalized path-length scores s(x, n) without requiring fault labels to isolate unusual electrical states.',
  },
  {
    id: 'detection',
    label: 'Anomaly Detection',
    category: 'Decision Gate',
    detail:
      'Flags records exceeding the Isolation Forest score boundary (≥ 0.62) or configured parameter thresholds as Normal vs Anomaly.',
  },
  {
    id: 'rf',
    label: 'Random Forest / XGBoost',
    category: 'Supervised ML',
    detail:
      '25 CART Gini-split decision trees classify flagged behaviour when labeled patterns are available.',
  },
  {
    id: 'classification',
    label: 'Operating-Condition Classification',
    category: 'Categorization',
    detail:
      'Assigns indicative categories: Normal operation, Overload-like behaviour, Voltage deviation, Unusual power consumption, Temperature deviation, or Power factor deviation.',
  },
  {
    id: 'xai',
    label: 'Explainable AI',
    category: 'Interpretability',
    detail:
      'Combines isolation split-depth weights and baseline z-scores into local feature contributions and plain-language inspection guidance.',
  },
  {
    id: 'waste',
    label: 'Energy Waste Estimation',
    category: 'Cost Analytics',
    detail:
      'Calculates Excess Energy = Observed − Expected Baseline (kWh) and multiplies by the configured ₹/kWh tariff when baseline data is available.',
  },
  {
    id: 'dashboard',
    label: 'Dashboard and Alert Management',
    category: 'Presentation',
    detail:
      'Surfaces live KPIs, interactive Recharts visuals, prioritized alert workflows, and formatted PDF/CSV engineering reports.',
  },
];

export const AboutProjectPage: React.FC = () => {
  const [selectedStageId, setSelectedStageId] = useState<string>('iforest');
  const activeStage =
    ARCHITECTURE_STAGES.find((s) => s.id === selectedStageId) ??
    ARCHITECTURE_STAGES[0];

  return (
    <div className="space-y-6">
      {/* Project Identity Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-6 sm:p-8">
        <div className="text-xs font-mono text-[#0284C7] dark:text-[#19B9E8] mb-2">
          {PROJECT_INFO.department} · {PROJECT_INFO.institution}
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          {PROJECT_INFO.name}
        </h1>
        <p className="mt-2 text-base sm:text-lg text-slate-700 dark:text-slate-200 max-w-3xl">
          {PROJECT_INFO.title}
        </p>

        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              <GraduationCap className="w-4 h-4 text-[#0284C7] dark:text-[#19B9E8]" />
              Project Guide
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800">
              <div className="font-display font-semibold text-slate-900 dark:text-white">
                {PROJECT_INFO.guide.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {PROJECT_INFO.guide.role}
              </div>
            </div>
          </div>

          <div className="md:col-span-8">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              <Users className="w-4 h-4 text-[#0284C7] dark:text-[#19B9E8]" />
              Team Members
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PROJECT_INFO.team.map((member) => (
                <div
                  key={member.usn}
                  className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      {member.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {member.role}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#0284C7] dark:text-[#19B9E8] shrink-0">
                    {member.usn}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive System Architecture Flow Diagram */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Interactive Data Flow & System Architecture
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Click any stage in the pipeline to inspect its mathematical and architectural role.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 flex flex-col items-center gap-1.5">
            {ARCHITECTURE_STAGES.map((stage, idx) => {
              const isSelected = stage.id === selectedStageId;
              return (
                <React.Fragment key={stage.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedStageId(stage.id)}
                    className={`w-full max-w-md px-4 py-2.5 rounded-lg border text-left transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-[#19B9E8] bg-[#19B9E8]/15 text-slate-900 dark:text-white shadow-[0_0_16px_rgba(25,185,232,0.16)]'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1B33] text-slate-700 dark:text-slate-300 hover:border-[#19B9E8]/40'
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-medium">
                      {stage.label}
                    </span>
                    <span className="font-mono text-[11px] text-[#0284C7] dark:text-[#19B9E8] shrink-0">
                      {stage.category}
                    </span>
                  </button>
                  {idx < ARCHITECTURE_STAGES.length - 1 && (
                    <ArrowDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-xl border border-[#19B9E8]/35 bg-slate-50 dark:bg-[#0B1B33] p-5 space-y-3">
            <div className="text-xs font-mono text-[#0284C7] dark:text-[#19B9E8]">
              Selected Pipeline Stage · {activeStage.category}
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {activeStage.label}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeStage.detail}
            </p>
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ArrowRight className="w-3.5 h-3.5 text-[#19B9E8]" />
              <span>
                Stage {ARCHITECTURE_STAGES.findIndex((s) => s.id === activeStage.id) + 1} of{' '}
                {ARCHITECTURE_STAGES.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Objectives, Methodology & Research Gap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Project Objectives
          </h2>
          <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            {PROJECT_INFO.objectives.map((obj, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="font-mono font-semibold text-[#0284C7] dark:text-[#19B9E8] shrink-0">
                  0{idx + 1}.
                </span>
                <span className="leading-relaxed">{obj}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Identified Research Gap
          </h2>
          <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            {PROJECT_INFO.researchGap.map((gap, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span className="leading-relaxed">{gap}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Methodology */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Engineering Methodology
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PROJECT_INFO.methodology.map((m) => (
            <div
              key={m.step}
              className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800"
            >
              <div className="font-mono text-xs text-[#0284C7] dark:text-[#19B9E8]">
                {m.step}
              </div>
              <div className="font-display font-semibold text-sm text-slate-900 dark:text-white mt-1">
                {m.title}
              </div>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {m.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Literature Review */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#10233F] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#0284C7] dark:text-[#19B9E8]" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Literature Review References
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {PROJECT_INFO.literatureReview.map((ref) => (
            <div
              key={ref.id}
              className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1B33] border border-slate-200 dark:border-slate-800 text-xs space-y-1"
            >
              <div className="font-mono text-[11px] text-[#0284C7] dark:text-[#19B9E8]">
                [{ref.id}] · {ref.year}
              </div>
              <div className="font-semibold text-slate-900 dark:text-white">
                {ref.title}
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                {ref.authors}
              </div>
              <div className="text-slate-500 dark:text-slate-400 italic">
                {ref.venue}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
