import React from 'react';

/**
 * Hanging Lamp component with realistic metal cone shade,
 * hanging cord from the ceiling, glowing emerald bulb,
 * and a downward conical volumetric beam of mint/emerald light.
 *
 * Sways naturally in a gentle pendulum arc like suspended in a soft breeze.
 * Light beam and ambient glow subtly shift in sync with the lamp.
 * Independent animation controller from the cat.
 */
export const HangingLamp: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`relative flex flex-col items-center pointer-events-none ${className}`}>
      {/* 1. Ceiling mount point (anchored, doesn't swing) */}
      <div className="w-8 h-2 rounded-b-md bg-gradient-to-r from-slate-700 via-slate-500 to-slate-700 shadow-md z-30" />

      {/* Styles for the smooth pendulum swing and light sway */}
      <style>{`
        @keyframes lampPendulumSwing {
          0% {
            transform: rotate(-2.8deg);
          }
          50% {
            transform: rotate(2.8deg);
          }
          100% {
            transform: rotate(-2.8deg);
          }
        }

        @keyframes lampBeamSway {
          0% {
            transform: translateX(-50%) rotate(-2.2deg) scaleX(0.95);
            opacity: 0.68;
          }
          50% {
            transform: translateX(-50%) rotate(2.2deg) scaleX(1.05);
            opacity: 0.82;
          }
          100% {
            transform: translateX(-50%) rotate(-2.2deg) scaleX(0.95);
            opacity: 0.68;
          }
        }

        @keyframes lampGlowPulse {
          0%, 100% {
            opacity: 0.6;
            transform: translate(-50%, -50%) scale(0.97);
          }
          50% {
            opacity: 0.85;
            transform: translate(-50%, -50%) scale(1.04);
          }
        }

        .animate-lamp-pendulum {
          animation: lampPendulumSwing 5.8s ease-in-out infinite;
          transform-origin: top center;
          will-change: transform;
        }

        .animate-beam-sway {
          animation: lampBeamSway 5.8s ease-in-out infinite;
          transform-origin: top center;
          will-change: transform, opacity;
        }

        .animate-glow-pulse {
          animation: lampGlowPulse 4.2s ease-in-out infinite;
          will-change: opacity, transform;
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-lamp-pendulum,
          .animate-beam-sway,
          .animate-glow-pulse {
            animation: none !important;
          }
        }
      `}</style>

      {/* 2. Swinging Lamp Assembly (Cord + Fixture + Shade + Bulb) */}
      <div className="animate-lamp-pendulum flex flex-col items-center relative -mt-0.5">
        {/* Thin metallic hanging cord */}
        <div className="w-0.5 h-16 sm:h-22 bg-gradient-to-b from-slate-600 via-slate-400 to-slate-800 shadow-sm" />

        {/* Lamp fixture / socket ring */}
        <div className="w-4 h-3 rounded-sm bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-700 shadow-sm -mt-0.5" />

        {/* Conical Lamp Shade */}
        <div className="relative z-20 flex flex-col items-center">
          {/* Metal cone shade */}
          <div
            className="w-24 sm:w-28 h-10 sm:h-12 bg-gradient-to-b from-[#141e22] via-[#0d161a] to-[#080f12] rounded-t-2xl border-t border-emerald-400/40 shadow-[0_-4px_12px_rgba(0,0,0,0.8)] relative overflow-hidden"
            style={{
              clipPath: 'polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%)',
            }}
          >
            {/* Subtle metallic reflection across shade */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12" />
          </div>

          {/* Lower rim with emerald illumination */}
          <div className="w-24 sm:w-28 h-1.5 bg-gradient-to-r from-emerald-600 via-emerald-300 to-emerald-600 rounded-full shadow-[0_0_15px_#10b981] -mt-0.5" />

          {/* Exposed glowing bulb at center */}
          <div className="w-4 h-4 -mt-2 bg-gradient-to-b from-white via-emerald-200 to-emerald-400 rounded-full shadow-[0_0_24px_#34d399,0_0_40px_#10b981]" />
        </div>

        {/* 3. Downward Conical Volumetric Light Beam (Swings with lamp) */}
        <div
          className="absolute top-26 sm:top-32 left-1/2 w-72 sm:w-96 h-80 sm:h-[420px] pointer-events-none z-10 animate-beam-sway"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, rgba(52, 211, 153, 0.42) 0%, rgba(16, 185, 129, 0.2) 35%, rgba(5, 150, 105, 0.06) 65%, transparent 80%)',
            clipPath: 'polygon(25% 0%, 75% 0%, 100% 100%, 0% 100%)',
            filter: 'blur(12px)',
          }}
        />

        {/* 4. Ambient Emerald Glow Halo around bulb */}
        <div className="absolute top-24 left-1/2 w-48 h-48 rounded-full bg-emerald-400/25 blur-2xl pointer-events-none z-0 animate-glow-pulse" />
      </div>
    </div>
  );
};
