import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface LogoIntroAnimationProps {
  onComplete: () => void;
  minDurationMs?: number;
}

const STATUS_MESSAGES = [
  'Preparing your digital study workspace...',
  'Loading question banks, smart notes & model tests...',
  'Welcome to HasibLearn',
];

const HASIB_LETTERS = ['H', 'a', 's', 'i', 'b'];
const LEARN_LETTERS = ['L', 'e', 'a', 'r', 'n'];

/**
 * HasibLearn – Smooth Luminous Horizon & Prism Entrance Animation
 * Pure compositor-only (transform & opacity) choreography synchronized
 * seamlessly with the dark obsidian & cyan Web Landing Hero.
 */
export const LogoIntroAnimation: React.FC<LogoIntroAnimationProps> = ({
  onComplete,
  minDurationMs = 7000,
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
    const duration = Math.max(4500, minDurationMs);
    const t1 = window.setTimeout(() => setStatusIdx(1), Math.round(duration * 0.35));
    const t2 = window.setTimeout(() => setStatusIdx(2), Math.round(duration * 0.72));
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
          'radial-gradient(ellipse 78% 58% at 50% 42%, #071C36 0%, #040B1A 52%, #030711 100%)',
      }}
    >
      {/* Subtle Perspective Horizon Grid */}
      <div
        aria-hidden="true"
        className="hl-intro-grid pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(34, 211, 238, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(34, 211, 238, 0.12) 1px, transparent 1px)',
          backgroundSize: '46px 46px',
          maskImage: 'radial-gradient(ellipse 68% 58% at 50% 48%, #000 10%, transparent 78%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 68% 58% at 50% 48%, #000 10%, transparent 78%)',
        }}
      />

      {/* Overhead Soft Cyan Spotlight Aura */}
      <div
        aria-hidden="true"
        className="hl-intro-aurora pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[400px] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(34, 211, 238, 0.22) 0%, rgba(14, 165, 233, 0.1) 46%, transparent 74%)',
        }}
      />

      {/* Top Balance Spacer */}
      <div className="h-6 shrink-0" aria-hidden="true" />

      {/* Center Prism Stage */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto max-w-lg w-full">
        {/* Expanding Horizontal Ignition Seam */}
        <div
          aria-hidden="true"
          className="hl-intro-seam pointer-events-none absolute top-14 w-72 sm:w-96 h-[1.5px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(34, 211, 238, 0.85) 50%, transparent 100%)',
          }}
        />

        {/* Ambient Prism Halo behind Emblem */}
        <div
          aria-hidden="true"
          className="hl-intro-halo pointer-events-none absolute -top-10 w-64 h-64 sm:w-72 sm:h-72 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(34, 211, 238, 0.30) 0%, rgba(14, 165, 233, 0.12) 45%, transparent 72%)',
          }}
        />

        {/* Smooth Rotating Prism Frame + Emblem */}
        <div className="relative flex items-center justify-center mb-7">
          <div
            aria-hidden="true"
            className="hl-intro-prism-frame absolute w-36 h-36 sm:w-40 sm:h-40 rounded-[34px] border border-cyan-300/30 bg-cyan-400/5"
          />

          <div className="hl-intro-emblem-card relative w-28 h-28 sm:w-32 sm:h-32 rounded-[28px] p-[4px] bg-gradient-to-br from-cyan-300/65 via-sky-400/30 to-blue-600/40 shadow-[0_24px_60px_-10px_rgba(34,211,238,0.42),0_12px_28px_-8px_rgba(0,0,0,0.85)] overflow-hidden">
            <div className="relative w-full h-full rounded-[24px] bg-[#061327] border border-white/15 flex items-center justify-center overflow-hidden">
              <img
                src="/assets/branding/hasiblearn-logo-icon.png"
                alt="HasibLearn Official Logo"
                width={128}
                height={128}
                className="w-full h-full object-contain rounded-[22px]"
                loading="eager"
                decoding="sync"
              />
            </div>

            {/* Diagonal Specular Sheen */}
            <div
              aria-hidden="true"
              className="hl-intro-sheen pointer-events-none absolute inset-y-0 w-24"
              style={{
                background:
                  'linear-gradient(108deg, transparent 10%, rgba(255,255,255,0.7) 50%, transparent 90%)',
              }}
            />
          </div>
        </div>

        {/* Split-Mask Brand Typography */}
        <div className="overflow-hidden px-3 pb-1">
          <h1
            aria-label="HasibLearn"
            className="text-[36px] sm:text-[48px] font-extrabold font-english tracking-tight leading-none flex items-baseline justify-center"
          >
            <span aria-hidden="true" className="inline-flex">
              {HASIB_LETTERS.map((ch, idx) => (
                <span
                  key={`h-${idx}`}
                  className="hl-intro-letter text-white"
                  style={{ animationDelay: `${1.1 + idx * 0.055}s` }}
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
                  className="hl-intro-letter text-transparent bg-clip-text bg-gradient-to-r from-[#38BDF8] via-[#22D3EE] to-[#67E8F9]"
                  style={{ animationDelay: `${1.42 + idx * 0.055}s` }}
                >
                  {ch}
                </span>
              ))}
              <span
                aria-hidden="true"
                className="hl-intro-underline absolute -bottom-1.5 inset-x-0 h-[3px] rounded-full bg-gradient-to-r from-[#06B6D4] via-[#22D3EE] to-[#67E8F9]"
              />
            </span>
          </h1>
        </div>

        {/* Authentic App Motto in English */}
        <p className="hl-intro-tagline-en mt-4 text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-cyan-300/95 font-english">
          SSC · HSC · Admission · BCS
        </p>

        <p className="hl-intro-tagline-bn mt-2 text-sm sm:text-base font-medium text-slate-200/90 font-english leading-relaxed max-w-sm">
          Digital Exam &amp; Learning Academy for Students
        </p>
      </div>

      {/* Minimal Light-Rail Progress Bar (Zero Skip Button) */}
      <div className="hl-intro-footer relative z-10 w-full max-w-[290px] pb-3 flex flex-col items-center gap-2.5">
        <div className="w-56 h-[3px] rounded-full bg-white/12 overflow-hidden">
          <div className="hl-intro-bar w-full h-full rounded-full bg-gradient-to-r from-[#0284C7] via-[#06B6D4] to-[#67E8F9]" />
        </div>

        <div className="relative h-5 w-full flex items-center justify-center">
          {STATUS_MESSAGES.map((msg, idx) => (
            <span
              key={msg}
              className={`absolute inset-0 flex items-center justify-center text-xs font-medium text-slate-300/90 font-hind text-center transition-opacity duration-700 whitespace-nowrap ${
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
