import React from 'react';

/**
 * Refined luminous Porcelain-Mint & Deep Teal auth backdrop
 * (with seamless Deep Teal Obsidian dark mode pairing) that harmonizes
 * with the official HasibLearn emerald-teal emblem.
 */
export const WaterDropletsBackground: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative flex-1 min-h-screen min-h-[100dvh] lg:min-h-full w-full bg-gradient-to-br from-[#F2FBF8] via-[#F8FDFB] to-[#E6F7F1] dark:from-[#041418] dark:via-[#061D22] dark:to-[#030D11] text-slate-900 dark:text-slate-100 overflow-x-hidden overflow-y-auto flex flex-col items-center px-3 sm:px-6 lg:px-10 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.75rem)] pb-[calc(var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))+1.25rem)] select-none">
      {/* 1. Desktop & Mobile Responsive Calm Emerald & Deep-Teal Aurora Glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute -top-24 -left-16 lg:left-[10%] w-[360px] h-[360px] lg:w-[540px] lg:h-[540px] rounded-full blur-[95px] lg:blur-[115px] bg-emerald-400/32 dark:bg-emerald-500/20 animate-blob-1"
          aria-hidden="true"
        />
        <div
          className="absolute top-[18%] -right-16 lg:right-[10%] w-[320px] h-[320px] lg:w-[500px] lg:h-[500px] rounded-full blur-[90px] lg:blur-[110px] bg-teal-400/28 dark:bg-teal-500/18 animate-blob-2"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-28 left-1/2 -translate-x-1/2 w-[420px] h-[280px] lg:w-[660px] lg:h-[340px] rounded-full blur-[100px] lg:blur-[120px] bg-cyan-400/22 dark:bg-[#0A5363]/40 animate-blob-3"
          aria-hidden="true"
        />
      </div>

      {/* 2. Subtle Architectural Dot-Matrix Surface Texture */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 opacity-45 dark:opacity-25"
        style={{
          backgroundImage: 'radial-gradient(rgba(16, 185, 129, 0.14) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* 3. Foreground Content Container */}
      <div className="relative z-10 w-full max-w-5xl my-auto">
        {children}
      </div>
    </div>
  );
};
