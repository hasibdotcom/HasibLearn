import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { Lock, ShieldCheck, Mail, Phone, Unlock } from 'lucide-react';

interface OtpVaultEmblemProps {
  filledCount: number;
  isLoading?: boolean;
  isVerified?: boolean;
  hasError?: boolean;
  channel?: 'email' | 'phone' | 'shield';
  size?: 'sm' | 'md';
}

/**
 * Dual counter-rotating precision telemetry rings + progressive 0-to-6 charge arc
 * + frosted glass shield crest with diagonal sheen & celebration burst.
 */
export const OtpVaultEmblem: React.FC<OtpVaultEmblemProps> = ({
  filledCount,
  isLoading = false,
  isVerified = false,
  hasError = false,
  channel = 'shield',
  size = 'md',
}) => {
  const gradId = useId().replace(/:/g, '');
  const progress = Math.max(0, Math.min(1, filledCount / 6));
  const isFull = filledCount === 6;

  // Progress arc geometry (r = 31 in 80x80 viewBox)
  const radius = 31;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = isVerified ? 0 : circumference * (1 - progress);

  const boxSize = size === 'sm' ? 'w-16 h-16' : 'w-20 h-20';
  const coreSize = size === 'sm' ? 'w-11 h-11 rounded-[14px]' : 'w-13 h-13 sm:w-14 sm:h-14 rounded-2xl';
  const iconSize = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6 sm:w-7 sm:h-7';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.78, y: -6 }}
      animate={{
        opacity: 1,
        scale: isVerified ? 1.08 : isFull ? 1.03 : 1,
        y: 0,
        x: hasError ? [-4, 4, -3, 3, 0] : 0,
      }}
      transition={{
        type: 'spring',
        stiffness: 340,
        damping: 22,
      }}
      className={`relative inline-flex items-center justify-center ${boxSize}`}
    >
      {/* Ambient Radial Aura */}
      <div
        aria-hidden="true"
        className={`hl-otp-vault-aura pointer-events-none absolute -inset-1 rounded-full blur-lg transition-colors duration-500 ${
          hasError
            ? 'bg-rose-500/30'
            : isVerified
            ? 'bg-emerald-400/50'
            : isFull || isLoading
            ? 'bg-teal-400/40'
            : 'bg-emerald-500/20'
        }`}
      />

      {/* Celebratory Expanding Shockwave Rings on Verification */}
      {isVerified && (
        <>
          <span
            aria-hidden="true"
            className="hl-otp-success-ripple pointer-events-none absolute inset-1 rounded-full border-2 border-emerald-400/80"
          />
          <span
            aria-hidden="true"
            className="hl-otp-success-ripple pointer-events-none absolute inset-1 rounded-full border border-teal-300/65"
            style={{ animationDelay: '0.45s' }}
          />
        </>
      )}

      {/* Concentric SVG Telemetry & Live 0-6 Progress Arc */}
      <svg
        viewBox="0 0 80 80"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={`otp-arc-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={hasError ? '#F43F5E' : '#0A5363'} />
            <stop offset="50%" stopColor={hasError ? '#FB7185' : '#10B981'} />
            <stop offset="100%" stopColor={hasError ? '#FDA4AF' : '#2DD4BF'} />
          </linearGradient>
        </defs>

        {/* Outer Rotating Calibrated Tick Ring */}
        <g
          className={isLoading ? 'hl-otp-ring-cw-fast' : 'hl-otp-ring-cw'}
          style={{ transformOrigin: '40px 40px' }}
        >
          <circle
            cx="40"
            cy="40"
            r="37"
            fill="none"
            stroke={hasError ? 'rgba(244,63,94,0.38)' : 'rgba(16,185,129,0.28)'}
            strokeWidth="1.2"
            strokeDasharray="2.5 5.5"
            strokeLinecap="round"
          />
        </g>

        {/* Counter-Rotating Inner Segmented Arc */}
        <g
          className="hl-otp-ring-ccw"
          style={{ transformOrigin: '40px 40px' }}
        >
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            stroke={
              isVerified || isFull
                ? 'rgba(45,212,191,0.55)'
                : 'rgba(16,185,129,0.18)'
            }
            strokeWidth="1"
            strokeDasharray="14 8 4 8"
            strokeLinecap="round"
          />
        </g>

        {/* Track Background Circle */}
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-emerald-200/45 dark:text-emerald-500/15"
          strokeWidth="2.6"
        />

        {/* Smooth Live 0-6 Charge Arc */}
        <motion.circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={`url(#otp-arc-${gradId})`}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
          style={{ transform: 'rotate(-90deg)', transformOrigin: '40px 40px' }}
        />
      </svg>

      {/* Core Frosted Glass Vault Shield */}
      <div
        className={`relative overflow-hidden ${coreSize} text-white flex items-center justify-center border border-white/30 transition-all duration-300 ${
          hasError
            ? 'bg-gradient-to-br from-rose-600 via-rose-500 to-amber-500 shadow-[0_12px_26px_-6px_rgba(244,63,94,0.55)]'
            : isVerified
            ? 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-400 shadow-[0_14px_32px_-4px_rgba(16,185,129,0.65)]'
            : isFull
            ? 'bg-gradient-to-br from-[#0A5363] via-[#059669] to-[#2DD4BF] shadow-[0_14px_30px_-6px_rgba(16,185,129,0.6)]'
            : 'bg-gradient-to-br from-[#0A5363] via-[#059669] to-[#10B981] shadow-[0_10px_24px_-6px_rgba(5,150,105,0.45)]'
        }`}
      >
        {/* Diagonal Crystal Sheen */}
        <span
          aria-hidden="true"
          className="hl-otp-glass-sheen pointer-events-none absolute -inset-y-4 w-6 bg-gradient-to-r from-transparent via-white/40 to-transparent"
        />

        {/* Active Holographic Scanner Beam Inside Shield During Verification */}
        {isLoading && !isVerified && (
          <span
            aria-hidden="true"
            className="hl-otp-scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />
        )}

        <AnimatePresence mode="wait" initial={false}>
          {isVerified ? (
            <motion.svg
              key="verified-check"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              viewBox="0 0 24 24"
              className={`${iconSize} text-white relative z-10`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 13l4 4L19 7" className="hl-otp-check-path" />
            </motion.svg>
          ) : isLoading ? (
            <motion.div
              key="verifying-shield"
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: [1, 1.08, 1], opacity: 1 }}
              transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
              className="relative z-10"
            >
              <ShieldCheck className={iconSize} />
            </motion.div>
          ) : isFull ? (
            <motion.div
              key="ready-unlock"
              initial={{ scale: 0.6, rotate: -14, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.75, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18 }}
              className="relative z-10"
            >
              <Unlock className={iconSize} />
            </motion.div>
          ) : channel === 'email' ? (
            <motion.div
              key="channel-email"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative z-10"
            >
              <Mail className={iconSize} />
            </motion.div>
          ) : channel === 'phone' ? (
            <motion.div
              key="channel-phone"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative z-10"
            >
              <Phone className={iconSize} />
            </motion.div>
          ) : (
            <motion.div
              key="channel-shield"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative z-10"
            >
              <ShieldCheck className={iconSize} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mini Lock Badge */}
        {!isVerified && (
          <motion.div
            animate={{ scale: isFull ? [1, 1.2, 1] : 1 }}
            transition={{ duration: 0.35 }}
            className={`absolute -bottom-1 -right-1 w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-full border-2 border-white dark:border-[#07181E] flex items-center justify-center shadow-xs z-20 ${
              hasError ? 'bg-rose-500' : isFull ? 'bg-teal-400' : 'bg-emerald-500'
            }`}
          >
            {isFull ? (
              <Unlock className="w-2.5 h-2.5 text-slate-950" />
            ) : (
              <Lock className="w-2.5 h-2.5 text-white" />
            )}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

interface OtpDigitChambersProps {
  digits: string[];
  inputRefs: React.MutableRefObject<(HTMLInputElement | null)[]>;
  onDigitChange: (index: number, value: string) => void;
  onKeyDown: (index: number, e: React.KeyboardEvent<HTMLInputElement>) => void;
  isLoading?: boolean;
  isVerified?: boolean;
  hasError?: boolean;
  layoutIdPrefix: string;
  ariaLabelPrefix?: string;
  compact?: boolean;
  onFocusIndexChange?: (idx: number) => void;
}

/**
 * Premier 6-chamber tactile OTP matrix featuring:
 * - Staggered 3D spring cascade entrance
 * - Magnetic sliding Framer Motion focus cursor ring (`layoutId`)
 * - Digit lock-in spring pop + radial shockwave ripple per keystroke
 * - Synchronized 6/6 left-to-right Lock-In energy sweep + node conduit
 */
export const OtpDigitChambers: React.FC<OtpDigitChambersProps> = ({
  digits,
  inputRefs,
  onDigitChange,
  onKeyDown,
  isLoading = false,
  isVerified = false,
  hasError = false,
  layoutIdPrefix,
  ariaLabelPrefix = 'Digit',
  compact = false,
  onFocusIndexChange,
}) => {
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [shockwaves, setShockwaves] = useState<Record<number, number>>({});
  const [lockSweepKey, setLockSweepKey] = useState<number>(0);
  const prevDigitsRef = useRef<string[]>(digits);

  const filledCount = digits.filter((d) => d.length === 1).length;
  const isFull = filledCount === 6;

  // Detect newly filled digit indices & 6/6 completion milestone
  useEffect(() => {
    const prev = prevDigitsRef.current;
    const prevFilledCount = prev.filter((d) => d.length === 1).length;
    const newlyFilled: number[] = [];

    digits.forEach((d, idx) => {
      if (d && d !== prev[idx]) {
        newlyFilled.push(idx);
      }
    });

    if (newlyFilled.length > 0) {
      setShockwaves((curr) => {
        const next = { ...curr };
        newlyFilled.forEach((idx) => {
          next[idx] = (next[idx] || 0) + 1;
        });
        return next;
      });
    }

    if (prevFilledCount < 6 && filledCount === 6) {
      setLockSweepKey((k) => k + 1);
    }

    prevDigitsRef.current = digits;
  }, [digits, filledCount]);

  return (
    <div className="space-y-2.5">
      {/* 6-Chamber Grid Container */}
      <div className="relative">
        {/* 6/6 Lock-In Wave Sweep Overlay */}
        {lockSweepKey > 0 && isFull && !isVerified && (
          <div
            key={`lock-sweep-${lockSweepKey}`}
            aria-hidden="true"
            className="hl-otp-lock-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 z-20 rounded-xl"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.28) 50%, transparent 100%)',
            }}
          />
        )}

        <LayoutGroup id={layoutIdPrefix}>
          <motion.div
            animate={hasError ? { x: [-6, 6, -5, 5, -2, 2, 0] } : { x: 0 }}
            transition={{ duration: 0.36 }}
            className={`grid grid-cols-6 ${compact ? 'gap-1.5' : 'gap-1.5 sm:gap-2'} w-full`}
          >
            {digits.map((digit, idx) => {
              const isFocused = focusedIndex === idx && !isLoading && !isVerified;
              const isFilled = digit.length === 1;
              const waveSeq = shockwaves[idx] || 0;

              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 14, scale: 0.86 }}
                  animate={{
                    opacity: 1,
                    y: isVerified ? -2 : isFull ? [0, -4, 0] : 0,
                    scale: isVerified ? 1.04 : isFilled ? 1.03 : isFocused ? 1.02 : 1,
                  }}
                  transition={{
                    opacity: { duration: 0.28, delay: idx * 0.045 },
                    y:
                      isFull && !isVerified
                        ? { duration: 0.42, delay: idx * 0.055, ease: [0.16, 1, 0.3, 1] }
                        : { type: 'spring', stiffness: 420, damping: 24, delay: idx * 0.045 },
                    scale: { type: 'spring', stiffness: 460, damping: 22 },
                  }}
                  className={`relative min-w-0 ${
                    isLoading && !isVerified ? 'hl-otp-wave-float' : ''
                  }`}
                  style={
                    isLoading && !isVerified
                      ? { animationDelay: `${idx * 90}ms` }
                      : undefined
                  }
                >
                  {/* Radial Shockwave Pulse on Digit Entry */}
                  {waveSeq > 0 && isFilled && !isVerified && (
                    <span
                      key={`shock-${idx}-${waveSeq}`}
                      aria-hidden="true"
                      className="hl-otp-digit-shockwave pointer-events-none absolute inset-0 rounded-xl border-2 border-emerald-400/75 z-0"
                    />
                  )}

                  {/* Sliding Magnetic Focus Reticle (glides from chamber to chamber) */}
                  {isFocused && (
                    <motion.div
                      layoutId={`${layoutIdPrefix}-focus-ring`}
                      transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                      aria-hidden="true"
                      className={`pointer-events-none -inset-[3px] absolute rounded-[14px] z-0 ${
                        hasError
                          ? 'ring-2 ring-rose-400/80 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
                          : 'ring-2 ring-emerald-500 dark:ring-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.34)]'
                      }`}
                    />
                  )}

                  {/* Top Precision Status Dot */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full z-20 transition-all duration-200 ${
                      isVerified
                        ? 'bg-emerald-500 scale-110 shadow-[0_0_6px_rgba(16,185,129,0.9)]'
                        : isFilled
                        ? 'bg-emerald-500 dark:bg-emerald-400 scale-100'
                        : isFocused
                        ? 'bg-teal-400/80 scale-90'
                        : 'bg-slate-300/60 dark:bg-slate-600/50 scale-75'
                    }`}
                  />

                  {/* Tactile Caret Indicator When Focused & Empty */}
                  {isFocused && !isFilled && (
                    <span
                      aria-hidden="true"
                      className="hl-otp-caret-blink pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto w-[2px] h-5 rounded-full bg-emerald-500/80 dark:bg-emerald-400/80 z-10"
                    />
                  )}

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
                    onFocus={() => {
                      setFocusedIndex(idx);
                      onFocusIndexChange?.(idx);
                    }}
                    onChange={(e) => onDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => onKeyDown(idx, e)}
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    aria-label={`${ariaLabelPrefix} ${idx + 1}`}
                    className={`relative z-10 w-full ${
                      compact ? 'h-11 text-base' : 'h-12 sm:h-14 text-lg sm:text-xl'
                    } min-w-0 text-center font-mono font-black rounded-xl border-2 transition-colors duration-150 focus:outline-none ${
                      hasError
                        ? 'border-rose-400 dark:border-rose-500 bg-rose-50/60 dark:bg-rose-950/40 text-rose-700 dark:text-rose-200'
                        : isVerified
                        ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50/95 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 shadow-[0_8px_22px_-4px_rgba(16,185,129,0.5)]'
                        : isFilled
                        ? 'border-emerald-600 dark:border-emerald-400 bg-white dark:bg-[#0D2A33] text-emerald-700 dark:text-emerald-300 shadow-[0_6px_18px_-4px_rgba(16,185,129,0.3)]'
                        : 'border-slate-200 dark:border-emerald-400/20 bg-white/95 dark:bg-[#051419] text-slate-900 dark:text-white hover:border-emerald-300 dark:hover:border-emerald-400/45'
                    }`}
                  />
                </motion.div>
              );
            })}
          </motion.div>
        </LayoutGroup>
      </div>

      {/* Connected 6-Node Neural Synapse Track */}
      <OtpSynapseTrack digits={digits} isVerified={isVerified} hasError={hasError} />
    </div>
  );
};

interface OtpSynapseTrackProps {
  digits: string[];
  isVerified?: boolean;
  hasError?: boolean;
}

export const OtpSynapseTrack: React.FC<OtpSynapseTrackProps> = ({
  digits,
  isVerified = false,
  hasError = false,
}) => {
  return (
    <div className="flex items-center px-2 pt-0.5" aria-hidden="true">
      {digits.map((digit, idx) => {
        const filled = isVerified || digit.length === 1;
        const nextFilled = idx < 5 && (isVerified || digits[idx + 1]?.length === 1);
        const linkLit = filled && nextFilled;

        return (
          <React.Fragment key={idx}>
            <motion.div
              animate={{
                scale: isVerified ? 1.25 : filled ? 1.15 : 0.88,
              }}
              transition={{
                type: 'spring',
                stiffness: 420,
                damping: 20,
                delay: isVerified ? idx * 0.045 : 0,
              }}
              className={`w-2.5 h-2.5 rounded-full border transition-colors duration-200 shrink-0 ${
                hasError
                  ? 'bg-rose-400 border-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]'
                  : filled
                  ? 'bg-gradient-to-tr from-[#0A5363] to-[#2DD4BF] border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.65)]'
                  : 'bg-slate-200 dark:bg-slate-700/70 border-slate-300 dark:border-slate-600'
              }`}
            />
            {idx < 5 && (
              <div className="relative flex-1 h-[2.5px] mx-1 rounded-full bg-slate-200/85 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{
                    scaleX: linkLit ? 1 : filled ? 0.48 : 0,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 300,
                    damping: 26,
                  }}
                  style={{ transformOrigin: 'left center' }}
                  className={`h-full w-full rounded-full ${
                    hasError
                      ? 'bg-rose-400'
                      : 'bg-gradient-to-r from-[#0A5363] via-[#10B981] to-[#2DD4BF]'
                  }`}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

interface OtpCircularCountdownProps {
  seconds: number;
  totalSeconds?: number;
}

export const OtpCircularCountdown: React.FC<OtpCircularCountdownProps> = ({
  seconds,
  totalSeconds = 60,
}) => {
  const r = 10;
  const c = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, seconds / totalSeconds));
  const offset = c * (1 - ratio);

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-500/30">
      <svg viewBox="0 0 24 24" className="w-4 h-4 -rotate-90 shrink-0" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r={r}
          fill="none"
          stroke="currentColor"
          className="text-emerald-200/70 dark:text-emerald-900"
          strokeWidth="2.5"
        />
        <circle
          cx="12"
          cy="12"
          r={r}
          fill="none"
          stroke="currentColor"
          className="text-emerald-600 dark:text-emerald-400 transition-all duration-1000 ease-linear"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
        00:{seconds.toString().padStart(2, '0')}
      </span>
    </span>
  );
};
