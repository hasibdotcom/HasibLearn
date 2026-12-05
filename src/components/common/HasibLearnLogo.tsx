import React, { useId } from 'react';

export interface HasibLearnLogoProps {
  variant?: 'icon' | 'horizontal' | 'vertical' | 'full';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showTagline?: boolean;
  taglineText?: string;
  glow?: boolean;
  animated?: boolean;
  textColor?: 'light' | 'dark' | 'auto';
  onClick?: () => void;
}

export const HasibLearnLogo: React.FC<HasibLearnLogoProps> = ({
  variant = 'horizontal',
  size = 'md',
  className = '',
  showTagline = false,
  taglineText = 'Learn • Grow • Succeed',
  glow = false,
  animated = true,
  textColor = 'auto',
  onClick,
}) => {
  const uid = useId().replace(/:/g, '');
  // Dimension mappings
  const iconDimensions: Record<
    string,
    { w: string; h: string; outerRounded: string; innerRounded: string; rimPad: string }
  > = {
    xs: {
      w: 'w-6 h-6',
      h: '24',
      outerRounded: 'rounded-[8px]',
      innerRounded: 'rounded-[6.5px]',
      rimPad: 'p-[1.5px]',
    },
    sm: {
      w: 'w-8 h-8',
      h: '32',
      outerRounded: 'rounded-[11px]',
      innerRounded: 'rounded-[9px]',
      rimPad: 'p-[1.5px]',
    },
    md: {
      w: 'w-10 h-10',
      h: '40',
      outerRounded: 'rounded-[14px]',
      innerRounded: 'rounded-[12px]',
      rimPad: 'p-[2px]',
    },
    lg: {
      w: 'w-16 h-16',
      h: '64',
      outerRounded: 'rounded-[20px]',
      innerRounded: 'rounded-[17.5px]',
      rimPad: 'p-[2.5px]',
    },
    xl: {
      w: 'w-24 h-24 sm:w-28 sm:h-28',
      h: '112',
      outerRounded: 'rounded-[26px]',
      innerRounded: 'rounded-[23px]',
      rimPad: 'p-[3px]',
    },
  };

  const textSizes: Record<string, { title: string; tagline: string }> = {
    xs: { title: 'text-sm font-extrabold', tagline: 'text-[9px]' },
    sm: { title: 'text-base font-extrabold', tagline: 'text-[10px]' },
    md: { title: 'text-lg font-extrabold tracking-tight', tagline: 'text-xs' },
    lg: { title: 'text-2xl font-black tracking-tight', tagline: 'text-xs sm:text-sm' },
    xl: { title: 'text-3xl sm:text-4xl font-black tracking-tight', tagline: 'text-sm sm:text-base' },
  };

  const currentIconDim = iconDimensions[size] || iconDimensions.md;
  const currentTextSize = textSizes[size] || textSizes.md;

  // Official Brain-Leaf Emerald-Teal Reference Logo asset
  const logoImageSrc = '/assets/branding/hasiblearn-logo-icon.png?v=20261205';

  const iconElement = (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${currentIconDim.w} select-none transition-transform duration-300 group-hover:scale-[1.05] ${
        animated && (glow || size === 'lg' || size === 'xl') ? 'hl-logo-gentle-breath' : ''
      }`}
    >
      {/* Breathing Ambient Emerald-Teal Aura */}
      {(glow || animated) && (
        <div
          aria-hidden="true"
          className={`absolute ${
            glow ? '-inset-1.5 opacity-80 blur-md' : '-inset-0.5 opacity-45 blur-[5px]'
          } rounded-2xl bg-gradient-to-tr from-[#0A5363]/45 via-emerald-400/40 to-teal-300/35 pointer-events-none ${
            animated ? 'hl-logo-halo-pulse' : ''
          }`}
        />
      )}

      {/* Clipped Prismatic Conic Rim + Crisp White Brain-Leaf Emblem Surface */}
      <div
        className={`relative w-full h-full ${currentIconDim.outerRounded} ${currentIconDim.rimPad} overflow-hidden shadow-[0_6px_18px_-4px_rgba(10,83,99,0.28)] flex items-center justify-center`}
      >
        {/* GPU-Only Rotating Conic Emerald-Teal Light Sweep Rim */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[45%] ${
            animated ? 'hl-logo-rim-spin' : ''
          }`}
          style={{
            background:
              'conic-gradient(from 0deg, #0A5363 0deg, #10B981 95deg, #6EE7B7 165deg, #2DD4BF 235deg, #059669 310deg, #0A5363 360deg)',
          }}
        />

        {/* Crisp White Inner Emblem Card (immune to .dark .bg-white override) */}
        <div
          className={`relative z-10 w-full h-full ${currentIconDim.innerRounded} overflow-hidden !bg-white flex items-center justify-center`}
        >
          {/* Ambient Neural Cortex Glow Behind Left Brain Hemisphere */}
          {animated && (
            <div
              aria-hidden="true"
              className="hl-brain-cortex-glow pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 36% 42%, rgba(45, 212, 191, 0.24) 0%, rgba(16, 185, 129, 0.14) 36%, transparent 66%)',
              }}
            />
          )}

          <img
            src={logoImageSrc}
            alt="HasibLearn Logo"
            width={currentIconDim.h}
            height={currentIconDim.h}
            className={`relative z-10 w-full h-full object-contain ${currentIconDim.innerRounded} p-[1.5px]`}
            loading="eager"
            decoding="async"
          />

          {/* Premier Neural Brain Impulse & Synaptic Firing Overlay */}
          {animated && size !== 'xs' && (
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-[1.5px] z-20 w-[calc(100%-3px)] h-[calc(100%-3px)]"
            >
              <defs>
                <linearGradient id={`hl-syn-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.95" />
                  <stop offset="50%" stopColor="#2DD4BF" stopOpacity="1" />
                  <stop offset="100%" stopColor="#34D399" stopOpacity="0.95" />
                </linearGradient>
              </defs>

              {/* Left Brain Outer & Inner Cortex Neural Impulse Paths */}
              <path
                d="M 48 20 C 37 14, 24 20, 21 32 C 15 38, 16 52, 27 57 C 32 66, 44 64, 46 53"
                fill="none"
                stroke={`url(#hl-syn-${uid})`}
                strokeWidth="2.4"
                strokeLinecap="round"
                className="hl-brain-synapse-path"
              />
              <path
                d="M 31 24 C 31 38, 41 44, 48 42 M 49 21 L 49 58"
                fill="none"
                stroke="#6EE7B7"
                strokeWidth="2"
                strokeLinecap="round"
                className="hl-brain-synapse-path-alt"
              />

              {/* Right Botanical Leaf Midrib & Upper Brain Fold Impulse */}
              <path
                d="M 51 83 C 51 67, 61 55, 76 41"
                fill="none"
                stroke="#6EE7B7"
                strokeWidth="2.1"
                strokeLinecap="round"
                className="hl-brain-leaf-path"
              />
              <path
                d="M 52 21 C 63 14, 75 21, 76 32"
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="1.9"
                strokeLinecap="round"
                className="hl-brain-synapse-path-alt"
              />

              {/* Staggered Bioluminescent Synaptic Firing Nodes */}
              <g className="hl-brain-node">
                <circle cx="33" cy="22" r="3.8" fill="#2DD4BF" opacity="0.34" />
                <circle cx="33" cy="22" r="1.7" fill="#A7F3D0" />
              </g>
              <g className="hl-brain-node hl-brain-node-2">
                <circle cx="21" cy="40" r="3.6" fill="#10B981" opacity="0.32" />
                <circle cx="21" cy="40" r="1.6" fill="#6EE7B7" />
              </g>
              <g className="hl-brain-node hl-brain-node-3">
                <circle cx="39" cy="54" r="3.8" fill="#2DD4BF" opacity="0.34" />
                <circle cx="39" cy="54" r="1.7" fill="#A7F3D0" />
              </g>
              <g className="hl-brain-node hl-brain-node-4">
                <circle cx="64" cy="22" r="3.4" fill="#34D399" opacity="0.3" />
                <circle cx="64" cy="22" r="1.5" fill="#A7F3D0" />
              </g>
            </svg>
          )}

          {animated && (
            <div
              aria-hidden="true"
              className="hl-logo-sheen pointer-events-none absolute inset-y-0 z-30 w-1/2"
              style={{
                background:
                  'linear-gradient(108deg, transparent 18%, rgba(255,255,255,0.68) 50%, transparent 82%)',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );

  const baseTextColor =
    textColor === 'dark'
      ? 'text-slate-900'
      : textColor === 'light'
      ? 'text-white'
      : 'text-slate-900 dark:text-white';

  if (variant === 'icon') {
    return (
      <div
        onClick={onClick}
        className={`inline-flex items-center ${onClick ? 'cursor-pointer' : ''} ${className}`}
      >
        {iconElement}
      </div>
    );
  }

  if (variant === 'vertical' || variant === 'full') {
    return (
      <div
        onClick={onClick}
        className={`inline-flex flex-col items-center text-center ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
      >
        {iconElement}
        <div className="mt-2.5 space-y-0.5">
          <div className={`${currentTextSize.title} font-english leading-tight ${baseTextColor}`}>
            <span>Hasib</span>
            <span
              className={
                animated
                  ? 'hl-color-flow-text'
                  : 'text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400'
              }
            >
              Learn
            </span>
          </div>
          {(showTagline || variant === 'full') && (
            <p
              className={`${currentTextSize.tagline} font-medium tracking-wider text-emerald-500 dark:text-emerald-400/90 font-english uppercase`}
            >
              {taglineText}
            </p>
          )}
        </div>
      </div>
    );
  }

  // Horizontal variant (default)
  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-2.5 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {iconElement}
      <div className="leading-tight text-left">
        <div className={`${currentTextSize.title} font-english ${baseTextColor}`}>
          <span>Hasib</span>
          <span
            className={
              animated
                ? 'hl-color-flow-text'
                : 'text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-400'
            }
          >
            Learn
          </span>
        </div>
        {showTagline && (
          <p className={`${currentTextSize.tagline} font-medium tracking-wider text-emerald-600 dark:text-emerald-400/90 uppercase font-english`}>
            {taglineText}
          </p>
        )}
      </div>
    </div>
  );
};
