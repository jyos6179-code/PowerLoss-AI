import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Building2,
  Cpu,
  Factory,
  GraduationCap,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ElectricalSchematicIllustration } from '../components/ElectricalSchematicIllustration';
import { PowerLossLogo } from '../components/Logo';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const features = [
    {
      num: '01',
      title: 'Smart Monitoring',
      desc: 'Tracks Voltage, Current, Active Power, Energy Consumption, Power Factor, and Equipment Temperature across continuous time-series intervals.',
      icon: Activity,
    },
    {
      num: '02',
      title: 'AI Anomaly Detection',
      desc: 'Trains an Isolation Forest ensemble on baseline load patterns and pairs it with a Random Forest operating-condition classifier.',
      icon: Cpu,
    },
    {
      num: '03',
      title: 'Explainable AI Insights',
      desc: 'Breaks down which electrical parameters shifted from baseline using transparent feature-contribution scores and plain-language summaries.',
      icon: BrainCircuit,
    },
    {
      num: '04',
      title: 'Energy Waste Estimation',
      desc: 'Quantifies excess energy (kWh) above expected baseline and translates wastage into estimated INR cost using configurable electricity tariffs.',
      icon: TrendingDown,
    },
  ];

  const applications = [
    {
      title: 'Commercial Buildings',
      desc: 'Monitor HVAC chillers, lighting feeders, and backup power buses for off-hours load drift or low power factor penalties.',
      icon: Building2,
    },
    {
      title: 'Educational Institutions',
      desc: 'Track campus laboratories, server rooms, and lecture blocks to identify abnormal equipment draw and reduce campus energy waste.',
      icon: GraduationCap,
    },
    {
      title: 'Small Industries',
      desc: 'Watch motor-driven machinery for overload-like current surges, phase voltage sags, and rising thermal stress before downtime occurs.',
      icon: Factory,
    },
  ];

  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#071426] text-slate-100 flex flex-col">
      {/* Top Navigation Bar (Strict 3-zone contract) */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#071426]/90 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <PowerLossLogo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a
              href="#features"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#applications"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Applications
            </a>
            <Link
              to="/upload"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              CSV Analysis
            </Link>
            <Link
              to="/about"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              About Project
            </Link>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-lg bg-[#19B9E8] text-[#071426] text-sm font-semibold hover:bg-[#38C9F2] transition-colors whitespace-nowrap shrink-0"
            >
              Explore Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-xs font-mono text-[#19B9E8] tracking-wide">
              Academic AIML Engineering Platform · Srinivas Institute of Technology
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-white leading-[1.08] text-balance">
              PowerLoss AI
            </h1>
            <p className="text-lg sm:text-xl font-medium text-slate-200 leading-snug max-w-xl">
              An Intelligent Machine Learning System for Electrical Anomaly Detection and Energy Wastage Monitoring.
            </p>
            <p className="text-base text-slate-400 leading-relaxed max-w-xl">
              Monitor electrical parameters intelligently, detect abnormal energy consumption, understand electrical anomalies, and identify opportunities to reduce energy wastage using machine learning.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#19B9E8] text-[#071426] font-semibold text-sm hover:bg-[#38C9F2] transition-colors whitespace-nowrap"
              >
                Explore Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={scrollToHowItWorks}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-700 bg-[#10233F] text-slate-100 font-semibold text-sm hover:border-[#19B9E8]/60 transition-colors whitespace-nowrap"
              >
                How It Works
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <ElectricalSchematicIllustration />
          </motion.div>
        </div>
      </section>

      {/* Four Feature Cards */}
      <section
        id="features"
        className="border-t border-slate-800/80 bg-[#0B1B33]/60 py-16 lg:py-20"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Core Platform Capabilities
            </h2>
            <p className="mt-2 text-slate-400 text-sm sm:text-base">
              Built as an end-to-end analytical pipeline combining preprocessing, tree-based anomaly detection, and transparent cost estimation.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.num}
                  className="rounded-xl border border-slate-800 bg-[#10233F] p-6 flex flex-col justify-between gap-4 hover:border-[#19B9E8]/40 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-lg bg-[#19B9E8]/12 border border-[#19B9E8]/25 flex items-center justify-center text-[#19B9E8]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs text-slate-500">
                        {feat.num}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Problem & Solution + How It Works */}
      <section id="how-it-works" className="py-16 lg:py-20 border-t border-slate-800/80">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-800 bg-[#10233F] p-7">
              <div className="text-xs font-mono text-red-400 mb-2">
                The Engineering Challenge
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                Why Conventional Energy Meters Fall Short
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Electrical faults and inefficient consumption increase electricity bills, damage equipment, and waste energy. Standard meters report cumulative totals but fail to separate expected operational demand changes from abnormal load behaviour.
              </p>
            </div>

            <div className="rounded-xl border border-[#19B9E8]/30 bg-[#10233F] p-7">
              <div className="text-xs font-mono text-[#19B9E8] mb-2">
                The PowerLoss AI Approach
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                Interpretable Detection & Wastage Analytics
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                PowerLoss AI learns normal electrical consumption patterns, detects deviations via Isolation Forest, classifies operating conditions with Random Forest, explains alerts in plain language, and estimates excess energy and cost through an interactive dashboard.
              </p>
            </div>
          </div>

          {/* 4-step pipeline summary */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1B33] p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  End-to-End Machine Learning Workflow
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  Test the full workflow directly in the interactive dashboard or upload your own CSV dataset.
                </p>
              </div>
              <Link
                to="/anomaly-detection"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#19B9E8] hover:underline whitespace-nowrap"
              >
                Open ML Detection Console
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  step: 'Step 01',
                  title: 'Preprocess & Engineer',
                  text: 'Impute missing readings, reject invalid ranges, normalize scales, and compute rolling load variance.',
                },
                {
                  step: 'Step 02',
                  title: 'Isolation Forest Scoring',
                  text: 'Measure average tree isolation depth to score unusual multi-parameter readings without requiring fault labels.',
                },
                {
                  step: 'Step 03',
                  title: 'Random Forest Classification',
                  text: 'Categorize flagged behaviour into indicative operating conditions such as overload-like draw or PF drop.',
                },
                {
                  step: 'Step 04',
                  title: 'Explain & Quantify Cost',
                  text: 'Surface top contributing features and compute excess energy above baseline multiplied by your tariff.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="p-4 rounded-lg border border-slate-800 bg-[#10233F]"
                >
                  <div className="font-mono text-xs text-[#19B9E8] mb-1">
                    {item.step}
                  </div>
                  <div className="font-display font-semibold text-white text-sm">
                    {item.title}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Supported Applications */}
      <section
        id="applications"
        className="border-t border-slate-800/80 bg-[#0B1B33]/60 py-16"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mb-8">
            Supported Applications
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {applications.map((app) => {
              const Icon = app.icon;
              return (
                <div
                  key={app.title}
                  className="rounded-xl border border-slate-800 bg-[#10233F] p-6"
                >
                  <Icon className="w-6 h-6 text-[#19B9E8] mb-4" />
                  <h3 className="font-display text-lg font-semibold text-white">
                    {app.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                    {app.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Disclaimer & Quiet Footer */}
      <footer className="border-t border-slate-800 bg-[#071426] py-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-4 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">
              <strong className="font-semibold text-amber-300">Disclaimer:</strong>{' '}
              PowerLoss AI is a decision-support and monitoring system. It does not replace certified electrical protection equipment or professional electrical fault diagnosis.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div>
              PowerLoss AI · Department of Artificial Intelligence and Machine Learning · Srinivas Institute of Technology, Mangalore
            </div>
            <div className="flex items-center gap-5">
              <Link to="/dashboard" className="hover:text-white transition-colors">
                Dashboard
              </Link>
              <Link to="/upload" className="hover:text-white transition-colors">
                Dataset Upload
              </Link>
              <Link to="/about" className="hover:text-white transition-colors">
                Project Team
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
