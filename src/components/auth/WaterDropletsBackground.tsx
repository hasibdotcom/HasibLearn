import React from 'react';

/**
 * Refined luminous Porcelain-Sky & Royal Sapphire auth backdrop
 * (with seamless Midnight Sapphire dark mode pairing) that matches
 * the official HasibLearn Royal Azure emblem.
 */
export const WaterDropletsBackground: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative flex-1 min-h-screen min-h-[100dvh] lg:min-h-full w-full bg-gradient-to-br from-[#F2F6FF] via-[#F9FBFF] to-[#E6F0FF] dark:from-[#050B1D] dark:via-[#081330] dark:to-[#040917] text-slate-900 dark:text-slate-100 overflow-x-hidden overflow-y-auto flex flex-col items-center px-3 sm:px-6 lg:px-10 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.75rem)] pb-[calc(var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))+1.25rem)] select-none">
      {/* 1. Soft Atmospheric Sapphire & Sky Aurora Glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute -top-36 -left-28 w-[420px] h-[420px] rounded-full blur-[120px] bg-sky-300/35 dark:bg-sky-500/18 animate-blob-1"
          aria-hidden="true"
        />
        <div
          className="absolute top-1/4 -right-28 w-[360px] h-[360px] rounded-full blur-[110px] bg-blue-400/25 dark:bg-blue-600/18 animate-blob-2"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-36 left-1/4 w-[480px] h-[320px] rounded-full blur-[130px] bg-indigo-300/25 dark:bg-indigo-500/15 animate-blob-3"
          aria-hidden="true"
        />
      </div>

      {/* 2. Subtle Architectural Dot-Matrix Surface Texture */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 opacity-45 dark:opacity-25"
        style={{
          backgroundImage: 'radial-gradient(rgba(37, 99, 235, 0.14) 1px, transparent 1px)',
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
