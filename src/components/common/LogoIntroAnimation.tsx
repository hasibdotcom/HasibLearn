import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface LogoIntroAnimationProps {
  onComplete: () => void;
  minDurationMs?: number;
}

const STATUS_MESSAGES = [
  'Preparing your study workspace...',
  'Loading question banks & notes...',
  'Welcome to Hasib Learn',
];

const HASIB_LETTERS = ['H', 'a', 's', 'i', 'b'];
const LEARN_LETTERS = ['L', 'e', 'a', 'r', 'n'];

const INTRO_MOTES = [
  { left: '14%', top: '76%', delay: '0.2s', duration: '3.2s', drift: '-10px', size: 'w-1.5 h-1.5' },
  { left: '26%', top: '28%', delay: '0.7s', duration: '3.6s', drift: '12px', size: 'w-2 h-2' },
  { left: '78%', top: '34%', delay: '0.4s', duration: '3.4s', drift: '-8px', size: 'w-1.5 h-1.5' },
  { left: '84%', top: '72%', delay: '1.1s', duration: '3.1s', drift: '10px', size: 'w-2 h-2' },
  { left: '42%', top: '18%', delay: '0.9s', duration: '3.5s', drift: '6px', size: 'w-1 h-1' },
  { left: '62%', top: '82%', delay: '1.3s', duration: '3.3s', drift: '-12px', size: 'w-1.5 h-1.5' },
];

/**
 * HasibLearn – Luminous Botanical Emerald Ripple, Prismatic Rim & Silk-Light Entrance
 * Pure GPU compositor-only choreography (transform & opacity), clean across
 * mobile, laptop, and widescreen desktop viewports.
 */
export const LogoIntroAnimation: React.FC<LogoIntroAnimationProps> = ({
  onComplete,
  minDurationMs = 4800,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const completedRef = useRef(false);
  const [statusIdx, setStatusIdx] = useState(0);

  useLayoutEffect(() => {
    try {
      document.getElementById('hl-boot-curtain')?.remove();
    } catch {}
  }, []);

  useEffect(() => {
    const duration = Math.max(3600, minDurationMs);
    const t1 = window.setTimeout(() => setStatusIdx(1), Math.round(duration * 0.34));
    const t2 = window.setTimeout(() => setStatusIdx(2), Math.round(duration * 0.68));
    const done = window.setTimeout(() => {
      if (completedRef.current) return;
      completedRef.current = true;
      onCompleteRef.current();
    }, duration);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(done);
    };
  }, [minDurationMs]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hasib Learn Welcome Animation"
      className="hl-intro-root fixed inset-0 z-[99999] flex flex-col items-center justify-between px-6 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+2rem)] pb-[calc(var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))+2rem)] select-none overflow-hidden text-white"
      style={{
        background:
          'radial-gradient(ellipse 80% 62% at 50% 44%, #05262E 0%, #041118 54%, #030710 100%)',
      }}
    >
      {/* Silky Ambient Aurora Light Curtains (Smooth across Laptop & Widescreen) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="hl-intro-silk-1 absolute -top-28 left-1/4 w-[min(920px,80vw)] h-[min(460px,52vh)] rounded-full blur-[95px]"
          style={{
            background:
              'radial-gradient(circle, rgba(16, 185, 129, 0.24) 0%, rgba(10, 83, 99, 0.08) 55%, transparent 78%)',
          }}
        />
        <div
          className="hl-intro-silk-2 absolute -bottom-24 right-1/4 w-[min(860px,76vw)] h-[min(420px,48vh)] rounded-full blur-[95px]"
          style={{
            background:
              'radial-gradient(circle, rgba(20, 184, 166, 0.20) 0%, rgba(5, 150, 105, 0.07) 55%, transparent 78%)',
          }}
        />
      </div>

      {/* Overhead Soft Emerald Spotlight */}
      <div
        aria-hidden="true"
        className="hl-intro-aurora pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[min(1080px,94vw)] h-[min(480px,54vh)] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.22) 0%, rgba(10, 83, 99, 0.10) 48%, transparent 74%)',
        }}
      />

      {/* Top Balance Spacer */}
      <div className="h-6 shrink-0" aria-hidden="true" />

      {/* Center Calm Ripple & Brain-Leaf Emblem Stage */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto max-w-xl w-full">
        {/* Soft Ambient Halo behind Emblem */}
        <div
          aria-hidden="true"
          className="hl-intro-halo pointer-events-none absolute -top-12 w-68 h-68 sm:w-76 sm:h-76 md:w-84 md:h-84 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(16, 185, 129, 0.34) 0%, rgba(10, 83, 99, 0.14) 48%, transparent 72%)',
          }}
        />

        {/* Expanding Botanical Ripples, Drifting Light Motes & Rotating Prismatic Brain-Leaf Emblem */}
        <div className="relative flex items-center justify-center mb-7">
          <div
            aria-hidden="true"
            className="hl-intro-ripple-1 pointer-events-none absolute w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-full border border-emerald-400/40"
          />
          <div
            aria-hidden="true"
            className="hl-intro-ripple-2 pointer-events-none absolute w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-full border border-teal-300/30"
          />
          <div
            aria-hidden="true"
            className="hl-intro-ripple-3 pointer-events-none absolute w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-full border border-emerald-200/20"
          />

          {/* Floating Emerald Light Motes */}
          <div aria-hidden="true" className="pointer-events-none absolute -inset-12">
            {INTRO_MOTES.map((mote, i) => (
              <span
                key={i}
                className={`hl-intro-mote absolute rounded-full bg-emerald-300/90 shadow-[0_0_8px_rgba(110,231,183,0.85)] ${mote.size}`}
                style={
                  {
                    left: mote.left,
                    top: mote.top,
                    animationDelay: mote.delay,
                    animationDuration: mote.duration,
                    '--hl-mote-x': mote.drift,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          <div className="hl-intro-emblem-card relative w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-[28px] p-[3px] shadow-[0_24px_60px_-10px_rgba(16,185,129,0.55),0_10px_28px_-8px_rgba(0,0,0,0.85)] overflow-hidden hl-logo-gentle-breath">
            {/* Orbital Precision Halo Ring */}
            <div
              aria-hidden="true"
              className="hl-logo-orbit-ring pointer-events-none absolute -inset-1 rounded-[32px] border border-emerald-300/35"
            />
            {/* GPU-Only Rotating Conic Prismatic Emerald Rim */}
            <div
              aria-hidden="true"
              className="hl-logo-rim-spin pointer-events-none absolute -inset-[45%]"
              style={{
                background:
                  'conic-gradient(from 0deg, #0A5363 0deg, #10B981 82deg, #A7F3D0 150deg, #2DD4BF 225deg, #059669 300deg, #0A5363 360deg)',
              }}
            />

            <div className="relative z-10 w-full h-full rounded-[25px] !bg-white isolate flex items-center justify-center overflow-hidden p-1">
              <div className="relative w-full h-full rounded-[22px] overflow-hidden">
                <img
                  src="/assets/branding/hasiblearn-logo-icon.png?v=20261205"
                  alt="Hasib Learn Official Logo"
                  width={128}
                  height={128}
                  className="relative z-10 w-full h-full object-contain"
                  loading="eager"
                  decoding="sync"
                />

                {/* Pixel-Aligned On-Line Neural Brain Impulse & Leaf Vitality SVG Overlay */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  style={{ mixBlendMode: 'screen' }}
                  className="pointer-events-none absolute inset-0 z-20 w-full h-full"
                >
                  <defs>
                    <linearGradient id="hl-intro-syn-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#CCFBF1" stopOpacity="0.98" />
                      <stop offset="50%" stopColor="#5EEAD4" stopOpacity="1" />
                      <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0.98" />
                    </linearGradient>
                    <filter id="hl-intro-glow" x="-15%" y="-15%" width="130%" height="130%">
                      <feGaussianBlur stdDeviation="1" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  <g className="hl-brain-base-track" fill="none" stroke="#5EEAD4" strokeLinecap="round" opacity="0.28">
                    <path
                      d="M 50 18 L 50 56 C 49.5 61.5, 44.5 64.5, 39.5 64.5 C 33.5 64.5, 30.5 59.5, 30.5 53.5 C 30.5 49, 34 47.5, 38 49.5 C 40.5 50.8, 40.5 54, 39.5 55.5"
                      strokeWidth="2.3"
                    />
                    <path
                      d="M 49.5 17.5 C 44.5 12.5, 35 14.5, 30.8 19.5 C 24.5 23.5, 20 28.5, 20 35.5 C 16 39, 15.5 47.5, 19.5 52.5 C 23 56.5, 28 57, 31.5 55.5"
                      strokeWidth="2.3"
                    />
                    <path
                      d="M 48.5 69 C 45 76.5, 45 84, 50 86 C 55 84, 55 75.5, 55.5 70 C 57.5 66, 69 63.5, 75.5 56.5 C 81.5 50, 83.5 41, 82.5 31.5"
                      strokeWidth="2.2"
                    />
                  </g>

                  <g filter="url(#hl-intro-glow)">
                    <path
                      d="M 50 18 L 50 56 C 49.5 61.5, 44.5 64.5, 39.5 64.5 C 33.5 64.5, 30.5 59.5, 30.5 53.5 C 30.5 49, 34 47.5, 38 49.5 C 40.5 50.8, 40.5 54, 39.5 55.5"
                      fill="none"
                      stroke="url(#hl-intro-syn-grad)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      className="hl-brain-synapse-path"
                    />
                    <path
                      d="M 49.5 17.5 C 44.5 12.5, 35 14.5, 30.8 19.5 C 24.5 23.5, 20 28.5, 20 35.5 C 16 39, 15.5 47.5, 19.5 52.5 C 23 56.5, 28 57, 31.5 55.5"
                      fill="none"
                      stroke="#99F6E4"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      className="hl-brain-synapse-path-alt"
                    />
                    <path
                      d="M 31 21 C 30.5 29.5, 34 35, 39.5 35.5 C 42 35.5, 42 29, 40.5 25.5"
                      fill="none"
                      stroke="#CCFBF1"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      className="hl-brain-synapse-bridge"
                    />
                    <path
                      d="M 20 38 C 23 41, 27 43, 30.5 44.5 M 39 36 C 37.5 39, 36.5 41, 35.5 42"
                      fill="none"
                      stroke="#A7F3D0"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="hl-brain-synapse-bridge"
                    />
                    <path
                      d="M 50.5 17.5 C 55.5 12.5, 64 14, 68 19.5 C 74.5 21, 77.5 25, 78.5 29.5"
                      fill="none"
                      stroke="#99F6E4"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      className="hl-brain-synapse-path-alt"
                    />
                    <path
                      d="M 68 20 C 69 27, 66.5 32.5, 61.5 36.5 C 59 38.5, 57.5 41.5, 57.5 43 M 65.5 21 C 61.5 22.5, 59.5 25.5, 58.6 30.5"
                      fill="none"
                      stroke="#5EEAD4"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="hl-brain-synapse-bridge"
                    />
                    <path
                      d="M 48.5 69 C 45 76.5, 45 84, 50 86 C 55 84, 55 75.5, 55.5 70 C 57.5 66, 69 63.5, 75.5 56.5 C 81.5 50, 83.5 41, 82.5 31.5"
                      fill="none"
                      stroke="#6EE7B7"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      className="hl-brain-leaf-path"
                    />
                    <path
                      d="M 49 69 C 54 65, 61 59, 68.5 50.5"
                      fill="none"
                      stroke="#A7F3D0"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      className="hl-brain-leaf-path"
                    />
                  </g>

                  <g className="hl-brain-node">
                    <circle cx="50" cy="18.2" r="1.5" fill="#ECFDF5" />
                  </g>
                  <g className="hl-brain-node hl-brain-node-2">
                    <circle cx="30.8" cy="19.5" r="1.5" fill="#CCFBF1" />
                  </g>
                  <g className="hl-brain-node hl-brain-node-3">
                    <circle cx="19.9" cy="36.5" r="1.45" fill="#A7F3D0" />
                  </g>
                  <g className="hl-brain-node hl-brain-node-4">
                    <circle cx="35.5" cy="63.8" r="1.5" fill="#ECFDF5" />
                  </g>
                  <g className="hl-brain-node hl-brain-node-5">
                    <circle cx="67.8" cy="20" r="1.45" fill="#CCFBF1" />
                  </g>
                  <g className="hl-brain-node hl-brain-node-6">
                    <circle cx="55.5" cy="62.5" r="1.4" fill="#A7F3D0" />
                  </g>
                </svg>

                {/* Clean Diagonal Specular Light Sweep */}
                <div
                  aria-hidden="true"
                  className="hl-intro-sheen pointer-events-none absolute inset-y-0 z-30 w-24"
                  style={{
                    background:
                      'linear-gradient(108deg, transparent 14%, rgba(255,255,255,0.78) 50%, transparent 86%)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Crisp Split-Mask Brand Typography */}
        <div className="overflow-hidden px-3 pb-1">
          <h1
            aria-label="Hasib Learn"
            className="text-[36px] sm:text-[46px] md:text-[52px] font-extrabold font-english tracking-tight leading-none flex items-baseline justify-center"
          >
            <span aria-hidden="true" className="inline-flex">
              {HASIB_LETTERS.map((ch, idx) => (
                <span
                  key={`h-${idx}`}
                  className="hl-intro-letter text-white"
                  style={{ animationDelay: `${0.46 + idx * 0.045}s` }}
                >
                  {ch}
                </span>
              ))}
            </span>
            <span className="inline-block w-1.5" />
            <span aria-hidden="true" className="relative inline-flex">
              {LEARN_LETTERS.map((ch, idx) => (
                <span
                  key={`l-${idx}`}
                  className="hl-intro-letter text-transparent bg-clip-text bg-gradient-to-r from-[#34D399] via-[#2DD4BF] to-[#6EE7B7]"
                  style={{ animationDelay: `${0.7 + idx * 0.045}s` }}
                >
                  {ch}
                </span>
              ))}
              <span
                aria-hidden="true"
                className="hl-intro-underline absolute -bottom-1.5 inset-x-0 h-[3px] rounded-full bg-gradient-to-r from-[#059669] via-[#10B981] to-[#6EE7B7]"
              />
            </span>
          </h1>
        </div>

        {/* Authentic App Motto in English */}
        <p className="hl-intro-tagline-en mt-4 text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-emerald-300/90 font-english">
          SSC · HSC · Admission · BCS
        </p>

        <p className="hl-intro-tagline-bn mt-2 text-sm sm:text-base font-medium text-slate-300 font-english leading-relaxed max-w-sm">
          Digital Exam &amp; Learning Academy for Students
        </p>
      </div>

      {/* Minimal Light-Rail Progress Bar */}
      <div className="hl-intro-footer relative z-10 w-full max-w-[290px] pb-3 flex flex-col items-center gap-2.5">
        <div className="w-52 h-[3px] rounded-full bg-white/12 overflow-hidden">
          <div className="hl-intro-bar w-full h-full rounded-full bg-gradient-to-r from-[#0A5363] via-[#10B981] to-[#6EE7B7]" />
        </div>

        <div className="relative h-5 w-full flex items-center justify-center">
          {STATUS_MESSAGES.map((msg, idx) => (
            <span
              key={msg}
              className={`absolute inset-0 flex items-center justify-center text-xs font-medium text-slate-300/85 font-english text-center transition-opacity duration-500 whitespace-nowrap ${
                statusIdx === idx ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {msg}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
