import React from 'react';
import { motion } from 'framer-motion';

export const ElectricalSchematicIllustration: React.FC = () => {
  return (
    <div className="relative w-full rounded-2xl border border-slate-200 dark:border-[#19B9E8]/25 bg-white dark:bg-[#0B1B33] p-5 sm:p-6 overflow-hidden">
      {/* Subtle architectural grid background */}
      <svg
        className="w-full h-auto"
        viewBox="0 0 640 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Animated schematic of the PowerLoss AI intelligent electrical monitoring pipeline"
      >
        <defs>
          <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="rgba(25,185,232,0.08)"
              strokeWidth="1"
            />
          </pattern>
          <linearGradient id="cyanPulse" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#19B9E8" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#19B9E8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        <rect width="640" height="400" rx="12" fill="url(#grid)" />

        {/* Connection Bus Lines */}
        <path
          d="M 110 110 H 240 L 280 185 H 360"
          stroke="#1E3A5F"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M 110 265 H 240 L 280 185"
          stroke="#1E3A5F"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M 360 185 H 525"
          stroke="#1E3A5F"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M 320 225 V 315 H 525"
          stroke="#1E3A5F"
          strokeWidth="2.5"
          strokeDasharray="6 6"
        />

        {/* Animated Current Flow Pulses */}
        <motion.path
          d="M 110 110 H 240 L 280 185 H 525"
          stroke="url(#cyanPulse)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="24 220"
          animate={{ strokeDashoffset: [244, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
        />
        <motion.path
          d="M 110 265 H 240 L 280 185"
          stroke="#19B9E8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="16 180"
          animate={{ strokeDashoffset: [196, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
        />

        {/* Node 1: Grid & Sensor Input */}
        <g transform="translate(32, 68)">
          <rect
            width="136"
            height="84"
            rx="10"
            fill="#10233F"
            stroke="#19B9E8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <text x="14" y="26" fill="#94A3B8" fontSize="11" fontFamily="DM Sans, sans-serif">
            Three-Phase Feeder
          </text>
          <text x="14" y="48" fill="#F8FAFC" fontSize="15" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            230.0 V · 12.5 A
          </text>
          <text x="14" y="68" fill="#19B9E8" fontSize="11" fontFamily="JetBrains Mono, monospace">
            PF 0.96 · 2.65 kW
          </text>
        </g>

        {/* Node 2: Thermal & Energy Telemetry */}
        <g transform="translate(32, 224)">
          <rect
            width="136"
            height="84"
            rx="10"
            fill="#10233F"
            stroke="#334155"
            strokeWidth="1.5"
          />
          <text x="14" y="26" fill="#94A3B8" fontSize="11" fontFamily="DM Sans, sans-serif">
            Meter & Thermal Node
          </text>
          <text x="14" y="48" fill="#F8FAFC" fontSize="15" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            45.8 kWh · 38 °C
          </text>
          <text x="14" y="68" fill="#10B981" fontSize="11" fontFamily="DM Sans, sans-serif">
            Preprocessing Active
          </text>
        </g>

        {/* Central ML Core: Isolation Forest + Random Forest */}
        <g transform="translate(268, 130)">
          <motion.circle
            cx="52"
            cy="55"
            r="52"
            stroke="#19B9E8"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            animate={{ rotate: 360 }}
            transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            style={{ originX: '52px', originY: '55px' }}
          />
          <rect
            x="4"
            y="16"
            width="96"
            height="78"
            rx="12"
            fill="#071426"
            stroke="#19B9E8"
            strokeWidth="2"
          />
          <path
            d="M54 31L44 48H52L50 61L60 44H52L54 31Z"
            fill="#19B9E8"
          />
          <text
            x="52"
            y="78"
            textAnchor="middle"
            fill="#F8FAFC"
            fontSize="11"
            fontWeight="600"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            ML Core
          </text>
        </g>

        {/* Node 3: Anomaly & Classification Output */}
        <g transform="translate(446, 142)">
          <rect
            width="162"
            height="86"
            rx="10"
            fill="#10233F"
            stroke="#10B981"
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          <text x="14" y="26" fill="#94A3B8" fontSize="11" fontFamily="DM Sans, sans-serif">
            Isolation & Random Forest
          </text>
          <text x="14" y="48" fill="#10B981" fontSize="14" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Normal Operation
          </text>
          <text x="14" y="68" fill="#CBD5E1" fontSize="11" fontFamily="JetBrains Mono, monospace">
            Score 0.24 · Conf 94%
          </text>
        </g>

        {/* Node 4: Explainable AI & Wastage */}
        <g transform="translate(446, 272)">
          <rect
            width="162"
            height="86"
            rx="10"
            fill="#10233F"
            stroke="#F59E0B"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <text x="14" y="26" fill="#94A3B8" fontSize="11" fontFamily="DM Sans, sans-serif">
            XAI & Cost Attribution
          </text>
          <text x="14" y="48" fill="#F8FAFC" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            1.50 kWh Excess
          </text>
          <text x="14" y="68" fill="#F59E0B" fontSize="11" fontFamily="JetBrains Mono, monospace">
            Est. ₹12.00 @ ₹8/kWh
          </text>
        </g>

        {/* Live Animated Waveform Bar at Bottom Left */}
        <g transform="translate(32, 338)">
          <text x="0" y="14" fill="#94A3B8" fontSize="11" fontFamily="DM Sans, sans-serif">
            Simulated Harmonic Load Envelope
          </text>
          <motion.path
            d="M 0 36 Q 30 14, 60 36 T 120 36 T 180 36 T 240 36 T 300 36"
            stroke="#19B9E8"
            strokeWidth="2"
            fill="none"
            animate={{ x: [0, -60] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
          />
        </g>
      </svg>
    </div>
  );
};
