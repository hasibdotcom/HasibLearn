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

/**
 * HasibLearn – Calm Botanical Emerald Ripple & Silk-Light Entrance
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
              'radial-gradient(circle, rgba(16, 185, 129, 0.22) 0%, rgba(10, 83, 99, 0.08) 55%, transparent 78%)',
          }}
        />
        <div
          className="hl-intro-silk-2 absolute -bottom-24 right-1/4 w-[min(860px,76vw)] h-[min(420px,48vh)] rounded-full blur-[95px]"
          style={{
            background:
              'radial-gradient(circle, rgba(20, 184, 166, 0.18) 0%, rgba(5, 150, 105, 0.07) 55%, transparent 78%)',
          }}
        />
      </div>

      {/* Overhead Soft Emerald Spotlight */}
      <div
        aria-hidden="true"
        className="hl-intro-aurora pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[min(1080px,94vw)] h-[min(480px,54vh)] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.20) 0%, rgba(10, 83, 99, 0.10) 48%, transparent 74%)',
        }}
      />

      {/* Top Balance Spacer */}
      <div className="h-6 shrink-0" aria-hidden="true" />

      {/* Center Calm Ripple & Brain-Leaf Emblem Stage */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto max-w-xl w-full">
        {/* Soft Ambient Halo behind Emblem */}
        <div
          aria-hidden="true"
          className="hl-intro-halo pointer-events-none absolute -top-10 w-64 h-64 sm:w-72 sm:h-72 md:w-80 md:h-80 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(16, 185, 129, 0.28) 0%, rgba(10, 83, 99, 0.12) 48%, transparent 72%)',
          }}
        />

        {/* Expanding Botanical Water-Leaf Ripples + Clean Brain-Leaf Emblem */}
        <div className="relative flex items-center justify-center mb-7">
          <div
            aria-hidden="true"
            className="hl-intro-ripple-1 pointer-events-none absolute w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-full border border-emerald-400/35"
          />
          <div
            aria-hidden="true"
            className="hl-intro-ripple-2 pointer-events-none absolute w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-full border border-teal-300/25"
          />

          <div className="hl-intro-emblem-card relative w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-[28px] p-[3px] bg-gradient-to-br from-emerald-300/75 via-teal-400/40 to-[#0A5363]/65 shadow-[0_22px_54px_-10px_rgba(16,185,129,0.42),0_10px_24px_-8px_rgba(0,0,0,0.8)] overflow-hidden">
            <div className="relative w-full h-full rounded-[25px] bg-white flex items-center justify-center overflow-hidden">
              <img
                src="/assets/branding/hasiblearn-logo-icon.png"
                alt="HasibLearn Official Logo"
                width={128}
                height={128}
                className="w-full h-full object-contain rounded-[24px] p-1"
                loading="eager"
                decoding="sync"
              />
            </div>

            {/* Clean Diagonal Specular Light Sweep */}
            <div
              aria-hidden="true"
              className="hl-intro-sheen pointer-events-none absolute inset-y-0 w-20"
              style={{
                background:
                  'linear-gradient(108deg, transparent 15%, rgba(255,255,255,0.68) 50%, transparent 85%)',
              }}
            />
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
                  style={{ animationDelay: `${0.48 + idx * 0.045}s` }}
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
                  className="hl-intro-letter text-transparent bg-clip-text bg-gradient-to-r from-[#34D399] via-[#22C58B] to-[#2DD4BF]"
                  style={{ animationDelay: `${0.72 + idx * 0.045}s` }}
                >
                  {ch}
                </span>
              ))}
              <span
                aria-hidden="true"
                className="hl-intro-underline absolute -bottom-1.5 inset-x-0 h-[3px] rounded-full bg-gradient-to-r from-[#059669] via-[#10B981] to-[#34D399]"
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
