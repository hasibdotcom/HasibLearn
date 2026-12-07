import React from 'react';

const FLOATING_MOTES = [
  { left: '12%', bottom: '12%', size: 6, dur: '7.2s', delay: '0s', drift: '14px' },
  { left: '26%', bottom: '20%', size: 4, dur: '8.6s', delay: '1.1s', drift: '-12px' },
  { left: '42%', bottom: '8%', size: 5, dur: '6.8s', delay: '2.4s', drift: '10px' },
  { left: '64%', bottom: '16%', size: 6, dur: '7.9s', delay: '0.6s', drift: '-16px' },
  { left: '78%', bottom: '10%', size: 4, dur: '8.4s', delay: '1.9s', drift: '12px' },
  { left: '88%', bottom: '24%', size: 5, dur: '7.1s', delay: '3.1s', drift: '-10px' },
];

/**
 * Refined luminous Porcelain-Mint & Deep Teal auth backdrop
 * (with seamless Deep Teal Obsidian dark mode pairing) that harmonizes
 * with the official Hasib Learn emerald-teal emblem.
 */
export const WaterDropletsBackground: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative flex-1 min-h-screen min-h-[100dvh] lg:min-h-full w-full bg-gradient-to-br from-[#F2FBF8] via-[#F8FDFB] to-[#E6F7F1] dark:from-[#041418] dark:via-[#061D22] dark:to-[#030D11] text-slate-900 dark:text-slate-100 overflow-x-hidden overflow-y-auto flex flex-col items-center px-2.5 sm:px-5 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.5rem)] pb-[calc(var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))+0.65rem)] select-none">
      {/* 1. Calm Emerald & Deep-Teal Aurora Glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute -top-24 -left-16 lg:left-[10%] w-[340px] h-[340px] lg:w-[520px] lg:h-[520px] rounded-full blur-[90px] lg:blur-[110px] bg-emerald-400/32 dark:bg-emerald-500/20 animate-blob-1"
          aria-hidden="true"
        />
        <div
          className="absolute top-[18%] -right-16 lg:right-[10%] w-[300px] h-[300px] lg:w-[480px] lg:h-[480px] rounded-full blur-[85px] lg:blur-[105px] bg-teal-400/28 dark:bg-teal-500/18 animate-blob-2"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-28 left-1/2 -translate-x-1/2 w-[400px] h-[260px] lg:w-[620px] lg:h-[320px] rounded-full blur-[95px] lg:blur-[115px] bg-cyan-400/22 dark:bg-[#0A5363]/40 animate-blob-3"
          aria-hidden="true"
        />

        {/* Subtle Floating Luminous Light Motes */}
        {FLOATING_MOTES.map((m, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="hl-auth-mote absolute rounded-full bg-emerald-400/55 dark:bg-emerald-300/45 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
            style={
              {
                left: m.left,
                bottom: m.bottom,
                width: `${m.size}px`,
                height: `${m.size}px`,
                '--hl-auth-dur': m.dur,
                '--hl-auth-delay': m.delay,
                '--hl-auth-drift': m.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* 2. Subtle Architectural Dot-Matrix Surface Texture */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 opacity-40 dark:opacity-22"
        style={{
          backgroundImage: 'radial-gradient(rgba(16, 185, 129, 0.14) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* 3. Foreground Content Container */}
      <div className="relative z-10 w-full max-w-4xl my-auto">
        {children}
      </div>
    </div>
  );
};
