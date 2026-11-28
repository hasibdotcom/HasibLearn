import React, { useEffect, useRef, useState } from 'react';

interface LogoIntroAnimationProps {
  onComplete: () => void;
  minDurationMs?: number;
}

const FLOATING_MOTES = [
  { left: '12%', top: '34%', delay: '0.2s', size: 'w-2 h-2', glow: 'rgba(125, 211, 252, 0.9)' },
  { left: '86%', top: '28%', delay: '0.6s', size: 'w-1.5 h-1.5', glow: 'rgba(253, 230, 138, 0.9)' },
  { left: '20%', top: '64%', delay: '1.1s', size: 'w-1.5 h-1.5', glow: 'rgba(147, 197, 253, 0.9)' },
  { left: '78%', top: '60%', delay: '0.45s', size: 'w-2 h-2', glow: 'rgba(165, 243, 252, 0.9)' },
  { left: '34%', top: '20%', delay: '1.5s', size: 'w-1.5 h-1.5', glow: 'rgba(165, 180, 252, 0.9)' },
  { left: '66%', top: '22%', delay: '0.9s', size: 'w-2 h-2', glow: 'rgba(186, 230, 253, 0.9)' },
  { left: '16%', top: '48%', delay: '2.1s', size: 'w-1.5 h-1.5', glow: 'rgba(254, 243, 199, 0.85)' },
  { left: '84%', top: '46%', delay: '2.6s', size: 'w-2 h-2', glow: 'rgba(191, 219, 254, 0.9)' },
  { left: '44%', top: '76%', delay: '1.8s', size: 'w-1.5 h-1.5', glow: 'rgba(125, 211, 252, 0.9)' },
  { left: '58%', top: '74%', delay: '3.1s', size: 'w-2 h-2', glow: 'rgba(253, 230, 138, 0.85)' },
];

const STAR_GLINTS = [
  { position: '-top-7 -left-10', delay: '1.85s', size: 'w-4 h-4', color: 'text-amber-200' },
  { position: '-top-4 -right-11', delay: '2.55s', size: 'w-5 h-5', color: 'text-sky-200' },
  { position: 'top-20 -left-12', delay: '5.55s', size: 'w-3.5 h-3.5', color: 'text-sky-300' },
  { position: 'top-18 -right-10', delay: '6.35s', size: 'w-4 h-4', color: 'text-amber-300' },
];

const DIAL_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);

const KICKER_ITEMS = [
  { text: 'Learn', delay: '1.55s' },
  { text: '·', delay: '1.75s', isSep: true },
  { text: 'Practice', delay: '1.9s' },
  { text: '·', delay: '2.08s', isSep: true },
  { text: 'Excel', delay: '2.22s' },
];

const HASIB_CHARS = ['H', 'a', 's', 'i', 'b'];
const LEARN_CHARS = ['L', 'e', 'a', 'r', 'n'];

const PRIMARY_TAGLINE_WORDS = [
  { text: 'শিক্ষা', accent: false },
  { text: 'ও', accent: false },
  { text: 'পরীক্ষার', accent: false },
  { text: 'আধুনিক', accent: true },
  { text: 'ডিজিটাল', accent: true },
  { text: 'প্ল্যাটফর্ম', accent: false },
];

const HIGHLIGHT_MOTTO_ITEMS = [
  { text: 'স্মার্ট নোটস', delay: '5.95s' },
  { text: '·', delay: '6.22s', isSep: true },
  { text: 'লাইভ পরীক্ষা', delay: '6.42s' },
  { text: '·', delay: '6.7s', isSep: true },
  { text: 'এআই টিউটর', delay: '6.9s' },
];

const SECONDARY_TAGLINE_WORDS = ['জ্ঞান,', 'অনুশীলন', 'ও', 'সাফল্যের', 'নতুন', 'অধ্যায়'];

const PHASE_CAPTIONS = [
  'Hasib Learn-এ আপনাকে স্বাগতম',
  'ডিজিটাল ক্লাসরুম ও রিসোর্স সাজানো হচ্ছে...',
  'জ্ঞান ও অনুশীলনের নতুন যাত্রা শুরু হচ্ছে',
  'সবকিছু প্রস্তুত, প্রবেশ করা হচ্ছে এখনই',
];

/**
 * Hasib Learn – 10.0-Second Non-Skippable Ultra-Smooth 60-120 FPS Splash Intro
 * Uses strictly compositor-only properties (transform & opacity) and feather-soft
 * radial gradients with zero dynamic CSS blur-filter passes for silky playback.
 */
export const LogoIntroAnimation: React.FC<LogoIntroAnimationProps> = ({
  onComplete,
  minDurationMs = 10000,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const completedRef = useRef(false);
  const [phaseIndex, setPhaseIndex] = useState<number>(0);

  useEffect(() => {
    const duration = Math.max(10000, minDurationMs);
    const t1 = window.setTimeout(() => setPhaseIndex(1), Math.round(duration * 0.25));
    const t2 = window.setTimeout(() => setPhaseIndex(2), Math.round(duration * 0.52));
    const t3 = window.setTimeout(() => setPhaseIndex(3), Math.round(duration * 0.77));
    const doneTimer = window.setTimeout(() => {
      if (completedRef.current) return;
      completedRef.current = true;
      onCompleteRef.current();
    }, duration);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(doneTimer);
    };
  }, [minDurationMs]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hasib Learn Splash Screen"
      className="hl-splash-overlay fixed inset-0 z-[99999] text-white flex flex-col items-center justify-between px-6 py-7 select-none overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 95% 75% at 50% 40%, #1742AD 0%, #0A1A48 38%, #040B22 74%, #02040D 100%)',
      }}
    >
      {/* Precision Dot-Matrix Constellation Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage: 'radial-gradient(rgba(147, 197, 253, 0.72) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          maskImage: 'radial-gradient(circle at 50% 42%, #000 10%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 42%, #000 10%, transparent 72%)',
        }}
      />

      {/* Feather-Soft Sweeping Nebula Aurora Curtain (Zero Blur Filter Cost) */}
      <div
        aria-hidden="true"
        className="hl-splash-aurora-wave pointer-events-none absolute -top-24 -inset-x-24 h-[460px]"
        style={{
          background:
            'radial-gradient(ellipse 52% 52% at 38% 36%, rgba(56, 189, 248, 0.24) 0%, rgba(56, 189, 248, 0.08) 42%, transparent 74%), radial-gradient(ellipse 46% 48% at 66% 42%, rgba(99, 102, 241, 0.2) 0%, rgba(99, 102, 241, 0.06) 44%, transparent 74%)',
        }}
      />

      {/* Volumetric Top Royal Aurora Cone */}
      <div
        aria-hidden="true"
        className="hl-splash-backdrop-shift pointer-events-none absolute inset-x-0 top-0 h-[440px]"
        style={{
          background:
            'radial-gradient(ellipse 70% 95% at 50% 0%, rgba(56, 189, 248, 0.34), rgba(37, 99, 235, 0.16) 52%, transparent 78%)',
        }}
      />

      {/* Dual Feather-Soft Stage Light Beams (Pure Radial/Linear Alpha Gradient) */}
      <div
        aria-hidden="true"
        className="hl-splash-beam-left pointer-events-none absolute -top-20 left-1/2 -ml-60 w-64 h-[520px]"
        style={{
          background:
            'radial-gradient(ellipse 50% 85% at 50% 18%, rgba(125, 211, 252, 0.2) 0%, rgba(59, 130, 246, 0.06) 48%, transparent 76%)',
        }}
      />
      <div
        aria-hidden="true"
        className="hl-splash-beam-right pointer-events-none absolute -top-20 left-1/2 w-64 h-[520px]"
        style={{
          background:
            'radial-gradient(ellipse 50% 85% at 50% 18%, rgba(253, 230, 138, 0.14) 0%, rgba(56, 189, 248, 0.06) 48%, transparent 76%)',
        }}
      />

      {/* Deep Horizon Glow Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 opacity-65"
        style={{
          background:
            'radial-gradient(ellipse 75% 100% at 50% 100%, rgba(29, 78, 216, 0.36), transparent 76%)',
        }}
      />

      {/* Floating Atmospheric Starlight Motes (Soft Radial Gradient Spheres) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {FLOATING_MOTES.map((mote, i) => (
          <span
            key={i}
            className={`hl-splash-mote absolute rounded-full ${mote.size}`}
            style={{
              left: mote.left,
              top: mote.top,
              animationDelay: mote.delay,
              background: `radial-gradient(circle, #ffffff 0%, ${mote.glow} 42%, transparent 75%)`,
            }}
          />
        ))}
      </div>

      {/* Top Safe Balance Spacer (Strictly No Skip Button) */}
      <div className="w-full h-8 shrink-0 pt-safe" aria-hidden="true" />

      {/* Center Stage */}
      <div className="relative flex flex-col items-center text-center my-auto z-10 max-w-md w-full">
        {/* Luminous Eclipse Horizon Arc Behind Center Stage */}
        <div
          aria-hidden="true"
          className="hl-splash-horizon-arc pointer-events-none absolute -top-24 w-[320px] h-[320px] sm:w-[370px] sm:h-[370px] rounded-full"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(56, 189, 248, 0.16) 0%, rgba(37, 99, 235, 0.07) 48%, transparent 72%)',
            boxShadow:
              'inset 0 1.5px 24px rgba(186, 230, 253, 0.22), 0 -8px 32px rgba(56, 189, 248, 0.14)',
          }}
        />

        {/* Feather-Soft Volumetric Aurora Halo behind Logo (Zero CSS Blur Filter) */}
        <div
          aria-hidden="true"
          className="hl-splash-glow pointer-events-none absolute -top-20 w-80 h-80 sm:w-96 sm:h-96 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(56, 189, 248, 0.4) 0%, rgba(37, 99, 235, 0.24) 32%, rgba(251, 191, 36, 0.09) 52%, transparent 72%)',
          }}
        />

        {/* Animated Sacred Geometric Octagram (Spin Isolated from Stroke Draw) */}
        <div
          aria-hidden="true"
          className="hl-splash-geo-spin pointer-events-none absolute -top-14 w-56 h-56 sm:w-64 sm:h-64"
        >
          <svg
            viewBox="0 0 240 240"
            className="hl-splash-sacred-geo w-full h-full"
            fill="none"
          >
            <rect
              x="44"
              y="44"
              width="152"
              height="152"
              rx="24"
              stroke="rgba(125, 211, 252, 0.45)"
              strokeWidth="1"
            />
            <rect
              x="44"
              y="44"
              width="152"
              height="152"
              rx="24"
              transform="rotate(45 120 120)"
              stroke="rgba(253, 230, 138, 0.4)"
              strokeWidth="1"
            />
            <circle
              cx="120"
              cy="120"
              r="96"
              stroke="rgba(186, 230, 253, 0.32)"
              strokeWidth="0.85"
            />
          </svg>
        </div>

        {/* Precision Celestial Degree Dial Ticks */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          className="hl-splash-dial-ticks pointer-events-none absolute -top-11 w-50 h-50 sm:w-58 sm:h-58"
          fill="none"
        >
          {DIAL_ANGLES.map((deg) => (
            <line
              key={deg}
              x1="110"
              y1="6"
              x2="110"
              y2={deg % 45 === 0 ? '15' : '11'}
              stroke={deg % 45 === 0 ? 'rgba(253, 230, 138, 0.65)' : 'rgba(186, 230, 253, 0.38)'}
              strokeWidth={deg % 45 === 0 ? '1.5' : '1'}
              strokeLinecap="round"
              transform={`rotate(${deg} 110 110)`}
            />
          ))}
        </svg>

        {/* Triple Staggered Harmonic Pulse Ripples */}
        <div
          aria-hidden="true"
          className="hl-splash-ripple-1 pointer-events-none absolute -top-5 w-38 h-38 sm:w-44 sm:h-44 rounded-full border border-sky-300/45"
        />
        <div
          aria-hidden="true"
          className="hl-splash-ripple-2 pointer-events-none absolute -top-5 w-38 h-38 sm:w-44 sm:h-44 rounded-full border border-blue-300/35"
        />
        <div
          aria-hidden="true"
          className="hl-splash-ripple-3 pointer-events-none absolute -top-5 w-38 h-38 sm:w-44 sm:h-44 rounded-full border border-amber-200/30"
        />

        {/* Outer Constellation Precision Ring */}
        <div
          aria-hidden="true"
          className="hl-splash-orbit-outer pointer-events-none absolute -top-12 w-52 h-52 sm:w-60 sm:h-60 rounded-full border border-dashed border-sky-200/28"
        />

        {/* Middle Reverse-Rotating Specular Orbital Ring */}
        <div
          aria-hidden="true"
          className="hl-splash-orbit-reverse pointer-events-none absolute -top-8 w-44 h-44 sm:w-52 sm:h-52 rounded-full"
          style={{
            background:
              'conic-gradient(from 40deg, transparent 0deg, rgba(186, 230, 253, 0.54) 65deg, transparent 145deg, rgba(253, 230, 138, 0.38) 235deg, transparent 330deg)',
            WebkitMaskImage:
              'radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 0.5px))',
            maskImage:
              'radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 0.5px))',
          }}
        />

        {/* Inner Specular Concentric Orbital Ring with Orbiting Light Satellites */}
        <div
          aria-hidden="true"
          className="hl-splash-orbit pointer-events-none absolute -top-4 w-36 h-36 sm:w-44 sm:h-44 rounded-full"
        >
          <div
            className="w-full h-full rounded-full border border-white/10"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(125, 211, 252, 0.82) 55deg, transparent 130deg, rgba(96, 165, 250, 0.58) 235deg, transparent 320deg)',
              WebkitMaskImage:
                'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))',
              maskImage:
                'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))',
            }}
          />
          <span
            className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full"
            style={{
              background: 'radial-gradient(circle, #ffffff 0%, rgba(125, 211, 252, 0.95) 45%, transparent 75%)',
            }}
          />
          <span
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full"
            style={{
              background: 'radial-gradient(circle, #ffffff 0%, rgba(253, 230, 138, 0.95) 45%, transparent 75%)',
            }}
          />
        </div>

        {/* Official Emblem Anchor with Twinkling 4-Point Star Glints & Gentle Levitation */}
        <div className="hl-splash-levitate relative flex items-center justify-center">
          {STAR_GLINTS.map((star, idx) => (
            <svg
              key={idx}
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="currentColor"
              className={`hl-splash-star-glint pointer-events-none absolute ${star.position} ${star.size} ${star.color}`}
              style={{ animationDelay: star.delay }}
            >
              <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
            </svg>
          ))}

          {/* Official Existing Logo Container with 3D Depth & Rotating Rim Sheen */}
          <div className="hl-splash-logo relative w-28 h-28 sm:w-34 sm:h-34 rounded-[32px] p-[5px] bg-gradient-to-br from-white/55 via-sky-200/32 to-amber-200/20 border border-white/35 shadow-[0_28px_72px_-12px_rgba(14,165,233,0.72),0_14px_34px_-8px_rgba(0,0,0,0.85),inset_0_1px_1.5px_rgba(255,255,255,0.65)] flex items-center justify-center overflow-hidden">
            <div
              aria-hidden="true"
              className="hl-splash-rim-spin pointer-events-none absolute -inset-4 opacity-65"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.58) 45deg, transparent 90deg, transparent 180deg, rgba(253,230,138,0.5) 225deg, transparent 270deg)',
              }}
            />

            <div className="relative w-full h-full rounded-[26px] overflow-hidden bg-gradient-to-b from-[#0E2050] to-[#060E24] border border-white/15 flex items-center justify-center">
              <img
                src="/assets/branding/hasiblearn-logo-icon.png"
                alt="Hasib Learn Official Logo"
                width={136}
                height={136}
                className="w-full h-full object-contain rounded-[22px]"
                loading="eager"
                decoding="sync"
              />
            </div>

            {/* Two Independent Continuous Single-Pass Light Sweeps */}
            <div
              aria-hidden="true"
              className="hl-splash-sweep-1 pointer-events-none absolute inset-y-0 w-32"
              style={{
                background:
                  'linear-gradient(108deg, transparent 8%, rgba(255,255,255,0.24) 32%, rgba(255,255,255,0.86) 50%, rgba(125,211,252,0.42) 68%, transparent 90%)',
              }}
            />
            <div
              aria-hidden="true"
              className="hl-splash-sweep-2 pointer-events-none absolute inset-y-0 w-32"
              style={{
                background:
                  'linear-gradient(108deg, transparent 8%, rgba(253,230,138,0.22) 32%, rgba(255,255,255,0.82) 50%, rgba(125,211,252,0.38) 68%, transparent 90%)',
              }}
            />
          </div>
        </div>

        {/* Feather-Soft Floor Reflection beneath Emblem */}
        <div
          aria-hidden="true"
          className="hl-splash-reflection pointer-events-none mt-3.5 w-36 sm:w-40 h-3 rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(125, 211, 252, 0.55) 0%, rgba(37, 99, 235, 0.2) 45%, transparent 74%)',
          }}
        />

        {/* Choreographed Kinetic Typography Stage */}
        <div className="mt-5 flex flex-col items-center">
          {/* Unboxed Title-Case Kicker Words */}
          <div
            aria-label="Learn, Practice, Excel"
            className="flex items-center justify-center gap-2 text-xs font-medium tracking-[0.14em] text-sky-200/90 font-english mb-1.5"
          >
            {KICKER_ITEMS.map((item, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className={`hl-splash-kicker-word ${item.isSep ? 'text-amber-300/85' : ''}`}
                style={{ animationDelay: item.delay }}
              >
                {item.text}
              </span>
            ))}
          </div>

          {/* Per-Letter Animated Brand Wordmark with Accent Underline & Dual Continuous Sheens */}
          <h1
            aria-label="Hasib Learn"
            className="relative text-[35px] sm:text-[44px] leading-tight font-extrabold font-english tracking-tight overflow-hidden px-2 pb-1"
          >
            <span aria-hidden="true" className="inline-flex items-baseline">
              {HASIB_CHARS.map((ch, idx) => (
                <span
                  key={`h-${idx}`}
                  className="hl-splash-char text-white"
                  style={{ animationDelay: `${2.15 + idx * 0.085}s` }}
                >
                  {ch}
                </span>
              ))}
              <span className="inline-block w-2.5" />
              <span className="relative inline-flex items-baseline">
                {LEARN_CHARS.map((ch, idx) => (
                  <span
                    key={`l-${idx}`}
                    className="hl-splash-char text-transparent bg-clip-text bg-gradient-to-b from-[#F0F9FF] via-[#7DD3FC] to-[#38BDF8]"
                    style={{ animationDelay: `${2.7 + idx * 0.085}s` }}
                  >
                    {ch}
                  </span>
                ))}
                {/* Illuminated Accent Stroke under "Learn" */}
                <span
                  aria-hidden="true"
                  className="hl-splash-wordmark-underline absolute -bottom-0.5 inset-x-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#38BDF8] via-[#BAE6FD] to-[#FDE68A]"
                />
              </span>
            </span>

            {/* Two Independent Wordmark Shimmer Sweeps */}
            <span
              aria-hidden="true"
              className="hl-splash-sheen-1 pointer-events-none absolute inset-y-0 w-24"
              style={{
                background:
                  'linear-gradient(105deg, transparent 15%, rgba(255,255,255,0.48) 50%, transparent 85%)',
              }}
            />
            <span
              aria-hidden="true"
              className="hl-splash-sheen-2 pointer-events-none absolute inset-y-0 w-24"
              style={{
                background:
                  'linear-gradient(105deg, transparent 15%, rgba(253,230,138,0.42) 50%, transparent 85%)',
              }}
            />
          </h1>

          {/* Illuminated Hairline Divider with Celestial 4-Point Star Center */}
          <div className="relative flex items-center justify-center w-44 my-3">
            <div className="hl-splash-divider w-full h-px bg-gradient-to-r from-transparent via-[#7DD3FC]/90 to-transparent" />
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="hl-splash-diamond absolute w-3.5 h-3.5 text-amber-300"
            >
              <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" />
            </svg>
          </div>

          {/* Primary Bengali Tagline: Word-by-Word Animated Reveal */}
          <p
            aria-label="শিক্ষা ও পরীক্ষার আধুনিক ডিজিটাল প্ল্যাটফর্ম"
            className="text-[15px] sm:text-[17px] font-semibold text-[#E0EEFF] tracking-wide font-hind flex flex-wrap items-center justify-center gap-x-1.5 leading-relaxed"
          >
            {PRIMARY_TAGLINE_WORDS.map((word, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className={`hl-splash-bn-word ${
                  word.accent
                    ? 'text-transparent bg-clip-text bg-gradient-to-r from-sky-200 via-cyan-200 to-amber-200 font-bold'
                    : ''
                }`}
                style={{ animationDelay: `${4.3 + idx * 0.2}s` }}
              >
                {word.text}
              </span>
            ))}
          </p>

          {/* Animated Bengali Highlight Trio (Unboxed Typography with · Separators) */}
          <div
            aria-label="স্মার্ট নোটস, লাইভ পরীক্ষা, এআই টিউটর"
            className="mt-2.5 flex items-center justify-center gap-2 text-xs font-medium text-amber-100/90 font-hind"
          >
            {HIGHLIGHT_MOTTO_ITEMS.map((item, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className={`hl-splash-motto-word ${item.isSep ? 'text-sky-300/80' : ''}`}
                style={{ animationDelay: item.delay }}
              >
                {item.text}
              </span>
            ))}
          </div>

          {/* Secondary Poetic Bengali Line: Final Act Word-by-Word Reveal */}
          <p
            aria-label="জ্ঞান, অনুশীলন ও সাফল্যের নতুন অধ্যায়"
            className="mt-2 text-xs sm:text-[13px] font-normal text-sky-200/85 tracking-wide font-hind flex flex-wrap items-center justify-center gap-x-1.5"
          >
            {SECONDARY_TAGLINE_WORDS.map((word, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className="hl-splash-subquote-word"
                style={{ animationDelay: `${7.05 + idx * 0.16}s` }}
              >
                {word}
              </span>
            ))}
          </p>
        </div>
      </div>

      {/* Smooth 10s Pixel-Locked GPU Progress Hairline & Opacity-Crossfading Captions */}
      <div className="hl-splash-loader-wrap pb-4 flex flex-col items-center gap-2.5 w-full max-w-[290px] z-10">
        <div className="relative w-52 h-[3.5px] rounded-full bg-white/12 overflow-visible">
          <div className="absolute inset-0 rounded-full overflow-hidden">
            <div className="hl-splash-progress-fill w-full h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#BAE6FD] to-[#FDE68A]" />
          </div>
          <span
            aria-hidden="true"
            className="hl-splash-progress-beacon absolute top-1/2 -left-1.5 w-3 h-3 rounded-full"
            style={{
              background:
                'radial-gradient(circle, #ffffff 0%, rgba(253, 230, 138, 0.95) 45%, transparent 78%)',
            }}
          />
        </div>

        <div className="relative h-5 w-full flex items-center justify-center">
          {PHASE_CAPTIONS.map((caption, idx) => (
            <span
              key={caption}
              className={`absolute inset-0 flex items-center justify-center text-xs font-medium tracking-wide text-[#CFE3FF]/95 font-hind text-center transition-opacity duration-700 ease-in-out whitespace-nowrap ${
                phaseIndex === idx ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {caption}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
