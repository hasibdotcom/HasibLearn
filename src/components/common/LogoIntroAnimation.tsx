import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface LogoIntroAnimationProps {
  onComplete: () => void;
  minDurationMs?: number;
}

const STATUS_MESSAGES = [
  'Preparing your study workspace...',
  'Loading question banks & notes...',
  'Welcome to HasibLearn',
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
      aria-label="HasibLearn Welcome Animation"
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

          <div className="hl-intro-emblem-card relative w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-[28px] p-[3px] shadow-[0_22px_54px_-10px_rgba(16,185,129,0.48),0_10px_24px_-8px_rgba(0,0,0,0.8)] overflow-hidden">
            {/* GPU-Only Rotating Conic Prismatic Emerald Rim */}
            <div
              aria-hidden="true"
              className="hl-logo-rim-spin pointer-events-none absolute -inset-[45%]"
              style={{
                background:
                  'conic-gradient(from 0deg, #0A5363 0deg, #10B981 90deg, #6EE7B7 160deg, #2DD4BF 230deg, #059669 305deg, #0A5363 360deg)',
              }}
            />

            <div className="relative z-10 w-full h-full rounded-[25px] !bg-white flex items-center justify-center overflow-hidden">
              <div
                aria-hidden="true"
                className="hl-brain-cortex-glow pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 36% 42%, rgba(45, 212, 191, 0.28) 0%, rgba(16, 185, 129, 0.16) 38%, transparent 68%)',
                }}
              />

              <img
                src="/assets/branding/hasiblearn-logo-icon.png?v=20261205"
                alt="HasibLearn Official Logo"
                width={128}
                height={128}
                className="relative z-10 w-full h-full object-contain rounded-[24px] p-1"
                loading="eager"
                decoding="sync"
              />

              {/* Precision Neural Brain Impulse & Leaf Vitality SVG Overlay */}
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                className="pointer-events-none absolute inset-1 z-20 w-[calc(100%-0.5rem)] h-[calc(100%-0.5rem)]"
              >
                <defs>
                  <linearGradient id="hl-intro-syn-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.95" />
                    <stop offset="50%" stopColor="#2DD4BF" stopOpacity="1" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.95" />
                  </linearGradient>
                </defs>

                <path
                  d="M 48 20 C 37 14, 24 20, 21 32 C 15 38, 16 52, 27 57 C 32 66, 44 64, 46 53"
                  fill="none"
                  stroke="url(#hl-intro-syn-grad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="hl-brain-synapse-path"
                />
                <path
                  d="M 31 24 C 31 38, 41 44, 48 42 M 49 21 L 49 58"
                  fill="none"
                  stroke="#6EE7B7"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  className="hl-brain-synapse-path-alt"
                />
                <path
                  d="M 51 83 C 51 67, 61 55, 76 41"
                  fill="none"
                  stroke="#6EE7B7"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  className="hl-brain-leaf-path"
                />
                <path
                  d="M 52 21 C 63 14, 75 21, 76 32"
                  fill="none"
                  stroke="#2DD4BF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="hl-brain-synapse-path-alt"
                />

                <g className="hl-brain-node">
                  <circle cx="33" cy="22" r="4" fill="#2DD4BF" opacity="0.36" />
                  <circle cx="33" cy="22" r="1.8" fill="#A7F3D0" />
                </g>
                <g className="hl-brain-node hl-brain-node-2">
                  <circle cx="21" cy="40" r="3.8" fill="#10B981" opacity="0.34" />
                  <circle cx="21" cy="40" r="1.7" fill="#6EE7B7" />
                </g>
                <g className="hl-brain-node hl-brain-node-3">
                  <circle cx="39" cy="54" r="4" fill="#2DD4BF" opacity="0.36" />
                  <circle cx="39" cy="54" r="1.8" fill="#A7F3D0" />
                </g>
                <g className="hl-brain-node hl-brain-node-4">
                  <circle cx="64" cy="22" r="3.6" fill="#34D399" opacity="0.32" />
                  <circle cx="64" cy="22" r="1.6" fill="#A7F3D0" />
                </g>
              </svg>

              {/* Clean Diagonal Specular Light Sweep */}
              <div
                aria-hidden="true"
                className="hl-intro-sheen pointer-events-none absolute inset-y-0 z-30 w-20"
                style={{
                  background:
                    'linear-gradient(108deg, transparent 15%, rgba(255,255,255,0.72) 50%, transparent 85%)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Crisp Split-Mask Brand Typography */}
        <div className="overflow-hidden px-3 pb-1">
          <h1
            aria-label="HasibLearn"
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
