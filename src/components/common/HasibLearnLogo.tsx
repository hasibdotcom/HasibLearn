import React from 'react';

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
          <img
            src={logoImageSrc}
            alt="HasibLearn Logo"
            width={currentIconDim.h}
            height={currentIconDim.h}
            className={`w-full h-full object-contain ${currentIconDim.innerRounded} p-[1.5px]`}
            loading="eager"
            decoding="async"
          />
          {animated && (
            <div
              aria-hidden="true"
              className="hl-logo-sheen pointer-events-none absolute inset-y-0 w-1/2"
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
