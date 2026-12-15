import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, LockOpen, Check } from 'lucide-react';

interface OtpVideoLockBadgeProps {
  isUnlocked?: boolean;
  isLoading?: boolean;
  hasError?: boolean;
  size?: 'sm' | 'md';
}

/**
 * Circular Luminous Lock Badge matching the reference video top emblem,
 * styled in HasibLearn's brand logo palette (#0A5363 -> #059669 -> #10B981 -> #2DD4BF).
 */
export const OtpVideoLockBadge: React.FC<OtpVideoLockBadgeProps> = ({
  isUnlocked = false,
  isLoading = false,
  hasError = false,
  size = 'md',
}) => {
  const outerDim = size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';
  const innerDim = size === 'sm' ? 'w-6.5 h-6.5' : 'w-8 h-8';
  const iconDim = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <motion.div
      animate={{
        scale: isUnlocked ? 1.08 : isLoading ? 1.02 : 1,
        x: hasError ? [-6, 6, -4, 4, 0] : 0,
      }}
      transition={{
        scale: { type: 'spring', stiffness: 380, damping: 20 },
        x: hasError ? { type: 'tween', duration: 0.34, ease: 'easeInOut' } : { duration: 0.2 },
      }}
      className={`relative inline-flex items-center justify-center ${outerDim} rounded-full select-none`}
    >
      {/* Ambient Outer Glow Halo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-1.5 rounded-full blur-md transition-all duration-500 ${
          hasError
            ? 'bg-rose-500/35'
            : isUnlocked
            ? 'bg-gradient-to-tr from-[#059669]/65 via-[#10B981]/60 to-[#2DD4BF]/65'
            : 'bg-gradient-to-tr from-[#0A5363]/45 via-[#059669]/40 to-[#2DD4BF]/40'
        }`}
      />

      {/* Crisp Translucent Outer Ring */}
      <div
        className={`relative z-10 w-full h-full rounded-full p-[1.5px] transition-colors duration-300 ${
          hasError
            ? 'bg-gradient-to-br from-rose-500 to-rose-400'
            : isUnlocked
            ? 'bg-gradient-to-br from-[#2DD4BF] via-[#10B981] to-[#059669] shadow-[0_8px_24px_-4px_rgba(16,185,129,0.55)]'
            : 'bg-gradient-to-br from-[#2DD4BF]/70 via-[#10B981]/60 to-[#0A5363]/80 shadow-[0_8px_20px_-6px_rgba(10,83,99,0.4)]'
        }`}
      >
        <div
          className={`w-full h-full rounded-full flex items-center justify-center transition-colors duration-300 ${
            hasError
              ? 'bg-rose-50 dark:bg-rose-950/90'
              : isUnlocked
              ? 'bg-gradient-to-br from-[#063C3F] via-[#059669] to-[#10B981]'
              : 'bg-white/95 dark:bg-[#082229]'
          }`}
        >
          <div
            className={`${innerDim} rounded-full flex items-center justify-center transition-colors duration-300 ${
              hasError
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                : isUnlocked
                ? 'bg-white/15 text-[#CCFBF1]'
                : 'bg-gradient-to-br from-[#0A5363]/12 to-[#10B981]/18 dark:from-[#0A5363]/55 dark:to-[#10B981]/30 text-[#059669] dark:text-[#6EE7B7]'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isUnlocked ? (
                <motion.div
                  key="badge-unlocked"
                  initial={{ scale: 0.45, rotate: -22, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 18 }}
                >
                  <LockOpen className={iconDim} />
                </motion.div>
              ) : (
                <motion.div
                  key="badge-locked"
                  initial={{ scale: 0.75, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <Lock className={iconDim} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

interface OtpVideoDigitBoxesProps {
  digits: string[];
  inputRefs: React.MutableRefObject<(HTMLInputElement | null)[]>;
  onDigitChange: (index: number, value: string) => void;
  onKeyDown: (index: number, e: React.KeyboardEvent<HTMLInputElement>) => void;
  isLoading?: boolean;
  isVerified?: boolean;
  hasError?: boolean;
  compact?: boolean;
  ariaLabelPrefix?: string;
}

/**
 * 6 Rounded Glass OTP Boxes matching the reference video (00:01 - 00:05):
 * - Focused empty slot shows an illuminated brand emerald-teal border + blinking vertical caret |
 * - Filled slots glow with HasibLearn's #0A5363 -> #10B981 -> #2DD4BF glass sheen & radial pop flash
 */
export const OtpVideoDigitBoxes: React.FC<OtpVideoDigitBoxesProps> = ({
  digits,
  inputRefs,
  onDigitChange,
  onKeyDown,
  isLoading = false,
  isVerified = false,
  hasError = false,
  compact = false,
  ariaLabelPrefix = 'Digit',
}) => {
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [flashCounts, setFlashCounts] = useState<Record<number, number>>({});
  const prevDigitsRef = useRef<string[]>(digits);

  useEffect(() => {
    const prev = prevDigitsRef.current;
    const newlyFilled: number[] = [];

    digits.forEach((d, idx) => {
      if (d && d !== prev[idx]) {
        newlyFilled.push(idx);
      }
    });

    if (newlyFilled.length > 0) {
      setFlashCounts((curr) => {
        const next = { ...curr };
        newlyFilled.forEach((idx) => {
          next[idx] = (next[idx] || 0) + 1;
        });
        return next;
      });
    }

    prevDigitsRef.current = digits;
  }, [digits]);

  return (
    <motion.div
      animate={hasError ? { x: [-8, 8, -6, 6, -3, 3, 0] } : { x: 0 }}
      transition={{ duration: 0.36, ease: 'easeInOut' }}
      className="flex items-center justify-center gap-1.5 sm:gap-2.5 w-full py-1"
    >
      {Array.from({ length: 6 }, (_, idx) => {
        const digit = digits[idx] || '';
        const isFilled = digit.length === 1;
        const isFocused = focusedIndex === idx && !isLoading && !isVerified;
        const flashSeq = flashCounts[idx] || 0;

        return (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10, scale: 0.92 }}
            animate={{
              opacity: 1,
              y: isFocused ? -2 : 0,
              scale: isFocused ? 1.04 : 1,
            }}
            transition={{
              opacity: { duration: 0.22, delay: idx * 0.04 },
              y: { type: 'spring', stiffness: 420, damping: 22 },
              scale: { type: 'spring', stiffness: 440, damping: 22 },
            }}
            className={`relative flex-1 min-w-0 ${
              compact ? 'max-w-[42px] h-11 rounded-xl' : 'max-w-[48px] h-11.5 sm:h-12 rounded-xl'
            } flex items-center justify-center overflow-hidden border transition-all duration-200 ${
              hasError
                ? 'bg-rose-50/90 dark:bg-rose-950/60 border-rose-400 dark:border-rose-500/75 shadow-[0_0_16px_-3px_rgba(244,63,94,0.35)]'
                : isFocused
                ? 'bg-white dark:bg-[#0B2A33] border-[#059669] dark:border-[#2DD4BF] ring-2 ring-[#10B981]/25 dark:ring-[#2DD4BF]/30 shadow-[0_8px_22px_-6px_rgba(16,185,129,0.42)]'
                : isFilled
                ? 'bg-gradient-to-b from-emerald-50/95 to-teal-50/80 dark:from-[#0A3A42]/90 dark:to-[#07262C]/90 border-[#10B981]/65 dark:border-[#10B981]/60 shadow-[0_6px_18px_-6px_rgba(16,185,129,0.3)]'
                : 'bg-slate-50/90 dark:bg-[#071D25]/85 border-slate-200/95 dark:border-emerald-400/20 hover:border-[#10B981]/50 dark:hover:border-[#2DD4BF]/45'
            }`}
          >
            {/* Radial Pop Light Flash on Digit Input (Matches Video 00:03-00:05 Glow Pulse) */}
            {flashSeq > 0 && isFilled && (
              <span
                key={`flash-${idx}-${flashSeq}`}
                aria-hidden="true"
                className="hl-otp-slot-flash pointer-events-none absolute inset-0 rounded-inherit bg-[radial-gradient(circle_at_center,rgba(45,212,191,0.48)_0%,rgba(16,185,129,0.18)_48%,transparent_75%)]"
              />
            )}

            {/* Visible Digit or Blinking Vertical Caret */}
            <div
              aria-hidden="true"
              className="pointer-events-none relative z-10 flex items-center justify-center w-full h-full"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {isFilled ? (
                  <motion.span
                    key={`val-${idx}-${digit}`}
                    initial={{ opacity: 0, scale: 0.45, y: 7 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.45, y: -7 }}
                    transition={{
                      type: 'spring',
                      stiffness: 500,
                      damping: 22,
                      opacity: { duration: 0.14 },
                    }}
                    className={`font-mono font-extrabold select-none tabular-nums ${
                      compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
                    } ${
                      hasError
                        ? 'text-rose-600 dark:text-rose-300'
                        : 'text-[#0A5363] dark:text-[#ECFDF5]'
                    }`}
                  >
                    {digit}
                  </motion.span>
                ) : isFocused ? (
                  <span
                    key={`caret-${idx}`}
                    className="hl-otp-caret-blink block w-[2px] h-5 sm:h-6 rounded-full bg-gradient-to-b from-[#059669] to-[#2DD4BF] shadow-[0_0_8px_rgba(16,185,129,0.7)]"
                  />
                ) : null}
              </AnimatePresence>
            </div>

            {/* Real Accessible Single-Digit Input (No Copy/Paste) */}
            <input
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              disabled={isLoading || isVerified}
              value={digit}
              onFocus={() => setFocusedIndex(idx)}
              onChange={(e) => onDigitChange(idx, e.target.value)}
              onKeyDown={(e) => onKeyDown(idx, e)}
              autoComplete={idx === 0 ? 'one-time-code' : 'off'}
              aria-label={`${ariaLabelPrefix} ${idx + 1}`}
              className="absolute inset-0 z-20 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            />
          </motion.div>
        );
      })}
    </motion.div>
  );
};

interface OtpVideoCountdownRingProps {
  seconds: number;
  totalSeconds?: number;
  label?: string;
}

/**
 * Circular SVG Ring Timer matching "Code expires in 00:XX" from the reference video.
 */
export const OtpVideoCountdownRing: React.FC<OtpVideoCountdownRingProps> = ({
  seconds,
  totalSeconds = 60,
  label = 'পুনরায় কোড পাঠাতে পারবেন',
}) => {
  const radius = 6.5;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, seconds / totalSeconds));
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="inline-flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300">
      <svg viewBox="0 0 18 18" className="w-4 h-4 -rotate-90 shrink-0" aria-hidden="true">
        <circle
          cx="9"
          cy="9"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="text-slate-200 dark:text-emerald-950"
        />
        <circle
          cx="9"
          cy="9"
          r={radius}
          fill="none"
          stroke="#10B981"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-[stroke-dashoffset] duration-700 ease-linear"
        />
      </svg>
      <span>{label}</span>
      <span className="font-mono font-bold text-[#059669] dark:text-[#6EE7B7] tabular-nums">
        00:{seconds.toString().padStart(2, '0')}
      </span>
    </div>
  );
};

interface OtpVideoVerificationStageProps {
  isLoading?: boolean;
  isVerified?: boolean;
  language?: 'bn' | 'en';
  compact?: boolean;
  verifyingSubtitle?: string;
  verifiedSubtitle?: string;
  redirectingLabel?: string;
}

interface ConfettiParticle {
  x: number;
  y: number;
  rotate: number;
  color: string;
  sizeClass: string;
  delay: number;
}

const CONFETTI_BURST: ConfettiParticle[] = [
  { x: -64, y: -38, rotate: -48, color: 'bg-[#10B981]', sizeClass: 'w-2 h-1.5 rounded-[2px]', delay: 0.02 },
  { x: 62, y: -42, rotate: 54, color: 'bg-[#2DD4BF]', sizeClass: 'w-2 h-2 rotate-45 rounded-[2px]', delay: 0.04 },
  { x: -78, y: -10, rotate: 72, color: 'bg-[#0A5363]', sizeClass: 'w-2 h-1.5 rounded-[2px]', delay: 0.05 },
  { x: 80, y: -12, rotate: -65, color: 'bg-[#34D399]', sizeClass: 'w-2 h-2 rounded-full', delay: 0.06 },
  { x: -54, y: 34, rotate: 38, color: 'bg-amber-400', sizeClass: 'w-2 h-1.5 rounded-[2px]', delay: 0.08 },
  { x: 58, y: 32, rotate: -42, color: 'bg-[#059669]', sizeClass: 'w-2 h-2 rotate-45 rounded-[2px]', delay: 0.09 },
  { x: -24, y: -50, rotate: 85, color: 'bg-[#6EE7B7]', sizeClass: 'w-2 h-1.5 rounded-[2px]', delay: 0.03 },
  { x: 28, y: -52, rotate: -78, color: 'bg-rose-400', sizeClass: 'w-2 h-2 rounded-[2px]', delay: 0.07 },
  { x: -34, y: 42, rotate: -55, color: 'bg-[#2DD4BF]', sizeClass: 'w-1.5 h-1.5 rounded-full', delay: 0.1 },
  { x: 34, y: 44, rotate: 45, color: 'bg-amber-300', sizeClass: 'w-2 h-1.5 rounded-[2px]', delay: 0.11 },
  { x: -88, y: 14, rotate: -30, color: 'bg-[#6EE7B7]', sizeClass: 'w-2 h-1.5 rounded-[2px]', delay: 0.08 },
  { x: 90, y: 16, rotate: 34, color: 'bg-[#10B981]', sizeClass: 'w-2 h-2 rotate-45 rounded-[2px]', delay: 0.09 },
  { x: 0, y: -56, rotate: 90, color: 'bg-amber-300', sizeClass: 'w-1.5 h-2 rounded-full', delay: 0.04 },
  { x: 4, y: 48, rotate: -90, color: 'bg-[#A7F3D0]', sizeClass: 'w-2 h-1.5 rounded-full', delay: 0.12 },
];

// Logo palette gradient across the 12 orbital dots (#0A5363 -> #059669 -> #10B981 -> #2DD4BF -> #A7F3D0)
const ORBIT_DOT_COLORS = [
  '#0A5363',
  '#0B666B',
  '#097969',
  '#059669',
  '#0D9488',
  '#10B981',
  '#22C58B',
  '#2DD4BF',
  '#34D399',
  '#6EE7B7',
  '#99F6E4',
  '#A7F3D0',
];

/**
 * Full Reference-Video Verification Choreography (10-Second Ceremony):
 * - Phase A (0ms - 4200ms): Verifying... -> 12-Dot Orbital Ring + 3 sequential checklist rows + live progress bar
 * - Phase B (4200ms - 10000ms): Verified successfully -> Glowing emerald card border + LockOpen badge + Large Checkmark Circle + 3 Concentric Radar Ripples + Confetti Burst + 100% Bar + Redirecting...
 */
export const OtpVideoVerificationStage: React.FC<OtpVideoVerificationStageProps> = ({
  isLoading = false,
  isVerified = false,
  language = 'bn',
  compact = false,
  verifyingSubtitle,
  verifiedSubtitle,
  redirectingLabel,
}) => {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!isVerified) {
      setElapsedMs(0);
      return;
    }

    const start = Date.now();
    const timer = window.setInterval(() => {
      const diff = Math.min(10000, Date.now() - start);
      setElapsedMs(diff);
      if (diff >= 10000) {
        window.clearInterval(timer);
      }
    }, 40);

    return () => window.clearInterval(timer);
  }, [isVerified]);

  const { stepStates, progressRatio, isUnlocked } = useMemo(() => {
    if (!isVerified) {
      return {
        stepStates: ['in_progress', 'waiting', 'waiting'] as const,
        progressRatio: isLoading ? 0.16 : 0.08,
        isUnlocked: false,
      };
    }

    if (elapsedMs < 1400) {
      return {
        stepStates: ['in_progress', 'waiting', 'waiting'] as const,
        progressRatio: 0.20 + (elapsedMs / 1400) * 0.20,
        isUnlocked: false,
      };
    }
    if (elapsedMs < 2800) {
      return {
        stepStates: ['done', 'in_progress', 'waiting'] as const,
        progressRatio: 0.40 + ((elapsedMs - 1400) / 1400) * 0.24,
        isUnlocked: false,
      };
    }
    if (elapsedMs < 4200) {
      return {
        stepStates: ['done', 'done', 'in_progress'] as const,
        progressRatio: 0.64 + ((elapsedMs - 2800) / 1400) * 0.21,
        isUnlocked: false,
      };
    }

    const postRatio = Math.min(1, 0.85 + ((elapsedMs - 4200) / 2200) * 0.15);
    return {
      stepStates: ['done', 'done', 'done'] as const,
      progressRatio: postRatio,
      isUnlocked: true,
    };
  }, [isVerified, isLoading, elapsedMs]);

  const copy =
    language === 'en'
      ? {
          verifyingTitle: 'Verifying...',
          verifyingSub: verifyingSubtitle || 'Checking your code securely',
          verifiedTitle: 'Verified successfully',
          verifiedSub: verifiedSubtitle || 'Welcome back — signing you in',
          rows: ['Code received', 'Matching your code', 'Securing your session'],
          statusDone: 'Done',
          statusProgress: 'In progress',
          statusWaiting: 'Waiting',
          redirecting: redirectingLabel || 'Redirecting to your account...',
        }
      : {
          verifyingTitle: 'যাচাই করা হচ্ছে...',
          verifyingSub: verifyingSubtitle || 'আপনার কোডটি নিরাপদে যাচাই করা হচ্ছে',
          verifiedTitle: 'সফলভাবে ভেরিফাই হয়েছে',
          verifiedSub: verifiedSubtitle || 'স্বাগতম — নিরাপদে আপনাকে প্রবেশ করানো হচ্ছে',
          rows: ['ওটিপি কোড গ্রহণ', 'নিরাপত্তা কোড মেলানো', 'সেশন সুরক্ষিতকরণ'],
          statusDone: 'সম্পন্ন',
          statusProgress: 'চলছে',
          statusWaiting: 'অপেক্ষমাণ',
          redirecting: redirectingLabel || 'আপনার অ্যাকাউন্টে প্রবেশ করা হচ্ছে...',
        };

  const centerSize = compact ? 'h-16' : 'h-20';
  const orbitRadius = compact ? 22 : 27;
  const checkCircleSize = compact ? 'w-11 h-11' : 'w-13 h-13';
  const checkIconSize = compact ? 'w-5.5 h-5.5' : 'w-6.5 h-6.5';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className={`relative overflow-hidden rounded-2xl transition-all duration-500 ${
        compact ? 'p-3 space-y-2' : 'p-3.5 sm:p-4 space-y-2.5'
      } ${
        isUnlocked
          ? 'bg-gradient-to-b from-[#ECFDF5] via-white to-[#F0FDFA] dark:from-[#06292E] dark:via-[#071D23] dark:to-[#072B2B] border border-[#10B981]/75 shadow-[0_0_28px_-6px_rgba(16,185,129,0.4)]'
          : 'bg-gradient-to-b from-slate-50/95 via-white to-emerald-50/50 dark:from-[#081F27] dark:via-[#071920] dark:to-[#092329] border border-emerald-200/80 dark:border-emerald-400/20 shadow-[0_12px_28px_-10px_rgba(10,83,99,0.2)]'
      }`}
    >
      {/* Top Radial Ambient Wash Behind Unlocked Checkmark */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isUnlocked ? 'opacity-100' : 'opacity-0'
        } bg-[radial-gradient(circle_at_50%_35%,rgba(16,185,129,0.2)_0%,rgba(45,212,191,0.07)_46%,transparent_76%)]`}
      />

      {/* Compact Header: Lock -> LockOpen Badge + Status Titles */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="mb-1.5">
          <OtpVideoLockBadge
            isUnlocked={isUnlocked}
            isLoading={!isUnlocked}
            size="sm"
          />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={isUnlocked ? 'hdr-verified' : 'hdr-verifying'}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
            className="space-y-0.5"
          >
            <h3
              className={`font-extrabold tracking-tight leading-tight ${
                compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
              } ${
                isUnlocked
                  ? 'text-[#059669] dark:text-[#6EE7B7]'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {isUnlocked ? copy.verifiedTitle : copy.verifyingTitle}
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              {isUnlocked ? copy.verifiedSub : copy.verifyingSub}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Center Stage: 12-Dot Orbital Ring -> Glowing Checkmark + Radar Ripples + Confetti */}
      <div className={`relative z-10 w-full ${centerSize} flex items-center justify-center`}>
        <AnimatePresence mode="wait" initial={false}>
          {!isUnlocked ? (
            <motion.div
              key="orbital-ring"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.72 }}
              transition={{ duration: 0.28 }}
              className="relative flex items-center justify-center w-16 h-16"
              aria-hidden="true"
            >
              {/* Soft Inner Glow Ring */}
              <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-[#0A5363]/15 via-[#10B981]/18 to-[#2DD4BF]/20 blur-md" />

              {/* Rotating 12-Dot Orbital Wheel */}
              <div className="hl-otp-orbit-spin relative w-full h-full">
                {ORBIT_DOT_COLORS.map((dotColor, i) => {
                  const angleRad = (i * 30 * Math.PI) / 180;
                  const x = Math.cos(angleRad) * orbitRadius;
                  const y = Math.sin(angleRad) * orbitRadius;
                  return (
                    <span
                      key={i}
                      style={{
                        left: `calc(50% + ${x.toFixed(1)}px)`,
                        top: `calc(50% + ${y.toFixed(1)}px)`,
                        backgroundColor: dotColor,
                        animationDelay: `${(i * 0.1).toFixed(2)}s`,
                        boxShadow: `0 0 8px ${dotColor}80`,
                      }}
                      className="hl-otp-orbit-dot absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full"
                    />
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="verified-centerpiece"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              className="relative flex items-center justify-center w-full h-full"
            >
              {/* 3 Concentric Expanding Radar Ripples (Video 00:08-00:10) */}
              <span
                aria-hidden="true"
                className={`hl-otp-ripple-ring pointer-events-none absolute ${checkCircleSize} rounded-full border border-[#10B981]/55 dark:border-[#2DD4BF]/55`}
              />
              <span
                aria-hidden="true"
                style={{ animationDelay: '0.62s' }}
                className={`hl-otp-ripple-ring pointer-events-none absolute ${checkCircleSize} rounded-full border border-[#059669]/45 dark:border-[#6EE7B7]/45`}
              />
              <span
                aria-hidden="true"
                style={{ animationDelay: '1.24s' }}
                className={`hl-otp-ripple-ring pointer-events-none absolute ${checkCircleSize} rounded-full border border-[#0A5363]/40 dark:border-[#10B981]/40`}
              />

              {/* Celebratory Confetti Burst Particles */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                {CONFETTI_BURST.map((piece, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                    animate={{
                      x: piece.x,
                      y: piece.y,
                      scale: [0, 1.35, 0.9],
                      opacity: [1, 1, 0],
                      rotate: piece.rotate,
                    }}
                    transition={{
                      type: 'tween',
                      duration: 1.45,
                      delay: piece.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`absolute ${piece.sizeClass} ${piece.color}`}
                  />
                ))}
              </div>

              {/* Large Glowing Emerald-Teal Checkmark Circle */}
              <div
                className={`relative z-10 ${checkCircleSize} rounded-full bg-gradient-to-br from-[#0A5363] via-[#059669] to-[#2DD4BF] p-[2px] shadow-[0_0_34px_rgba(16,185,129,0.65)]`}
              >
                <div className="w-full h-full rounded-full bg-gradient-to-br from-[#059669] via-[#10B981] to-[#2DD4BF] flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    className={`${checkIconSize} text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.2)]`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 13l4 4L19 7" className="hl-otp-check-path" />
                  </svg>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 3 Sequential Live Verification Step Rows */}
      <div className="relative z-10 space-y-1.5">
        {copy.rows.map((rowLabel, idx) => {
          const state = stepStates[idx];
          const isDone = state === 'done';
          const isInProgress = state === 'in_progress';

          return (
            <div
              key={rowLabel}
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] transition-all duration-300 ${
                isDone
                  ? 'bg-emerald-50/90 dark:bg-[#0B3338]/75 border-[#10B981]/45 text-slate-900 dark:text-white'
                  : isInProgress
                  ? 'bg-white dark:bg-[#092730] border-[#059669]/40 dark:border-[#2DD4BF]/40 text-slate-900 dark:text-white shadow-2xs'
                  : 'bg-slate-100/70 dark:bg-[#061820]/70 border-slate-200/80 dark:border-emerald-400/10 text-slate-400 dark:text-slate-500'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {isDone ? (
                  <motion.span
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                    className="w-4 h-4 rounded-full bg-gradient-to-br from-[#059669] to-[#2DD4BF] text-white flex items-center justify-center shrink-0 shadow-[0_0_8px_rgba(16,185,129,0.45)]"
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </motion.span>
                ) : isInProgress ? (
                  <span
                    aria-hidden="true"
                    className="w-4 h-4 rounded-full border-2 border-[#10B981]/30 border-t-[#10B981] animate-spin shrink-0"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-700 shrink-0"
                  />
                )}
                <span className="font-semibold truncate">{rowLabel}</span>
              </div>

              <span
                className={`text-[10.5px] font-bold shrink-0 transition-colors ${
                  isDone
                    ? 'text-[#059669] dark:text-[#6EE7B7]'
                    : isInProgress
                    ? 'text-[#0A5363] dark:text-[#2DD4BF]'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {isDone
                  ? copy.statusDone
                  : isInProgress
                  ? copy.statusProgress
                  : copy.statusWaiting}
              </span>
            </div>
          );
        })}
      </div>

      {/* Smooth Logo-Gradient Progress Bar */}
      <div className="relative z-10 space-y-1.5 pt-0.5">
        <div className="relative h-1.5 w-full rounded-full bg-slate-200/85 dark:bg-[#051419] overflow-hidden">
          <div
            style={{
              transform: `scaleX(${Math.max(0.05, Math.min(1, progressRatio))})`,
              transformOrigin: 'left center',
            }}
            className="h-full w-full rounded-full bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#2DD4BF] transition-transform duration-300 ease-out shadow-[0_0_10px_rgba(45,212,191,0.5)]"
          />
        </div>

        <div className="h-3.5 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {isUnlocked && (
              <motion.p
                key="redirecting-msg"
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="text-[10.5px] font-semibold text-slate-600 dark:text-emerald-200/90 text-center"
              >
                {copy.redirecting}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};
