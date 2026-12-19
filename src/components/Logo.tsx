import React from 'react';

interface LogoProps {
  collapsed?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const PowerLossLogo: React.FC<LogoProps> = ({
  collapsed = false,
  size = 'md',
}) => {
  const iconDim = size === 'lg' ? 'w-10 h-10' : size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      <div
        className={`${iconDim} rounded-lg bg-[#19B9E8]/15 border border-[#19B9E8]/40 flex items-center justify-center shadow-[0_0_16px_rgba(25,185,232,0.18)] shrink-0`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="w-5 h-5"
          aria-hidden="true"
        >
          {/* Outer AI Circuit Node Ring */}
          <path
            d="M6 10V7.5C6 6.67 6.67 6 7.5 6H10M22 6H24.5C25.33 6 26 6.67 26 7.5V10M26 22V24.5C26 25.33 25.33 26 24.5 26H22M10 26H7.5C6.67 26 6 25.33 6 24.5V22"
            stroke="#19B9E8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Circuit Traces */}
          <circle cx="6" cy="16" r="1.5" fill="#19B9E8" />
          <circle cx="26" cy="16" r="1.5" fill="#19B9E8" />
          {/* Lightning Bolt Core */}
          <path
            d="M17.2 7.5L11.2 17H16L14.8 24.5L20.8 15H16L17.2 7.5Z"
            fill="#19B9E8"
            stroke="#E0F7FF"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <span
          className={`font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap ${textSize}`}
        >
          PowerLoss <span className="text-[#0284C7] dark:text-[#19B9E8]">AI</span>
        </span>
      )}
    </div>
  );
};
