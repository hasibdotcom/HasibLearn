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
      className={`relative inline-flex items-center justify-center shrink-0 ${currentIconDim.w} select-none transition-transform duration-300 group-hover:scale-[1.06] ${
        animated ? 'hl-logo-gentle-breath' : ''
      }`}
    >
      {/* Multi-Layer Breathing Ambient Emerald-Teal Aura */}
      {(glow || animated) && (
        <>
          <div
            aria-hidden="true"
            className={`absolute ${
              glow ? '-inset-2 opacity-85 blur-md' : '-inset-1 opacity-55 blur-[6px]'
            } rounded-2xl bg-gradient-to-tr from-[#0A5363]/55 via-emerald-400/45 to-teal-300/45 pointer-events-none ${
              animated ? 'hl-logo-halo-pulse' : ''
            }`}
          />
          {animated && (size === 'md' || size === 'lg' || size === 'xl' || glow) && (
            <div
              aria-hidden="true"
              className={`hl-logo-orbit-ring pointer-events-none absolute -inset-1 ${currentIconDim.outerRounded} border border-emerald-400/35`}
            />
          )}
        </>
      )}

      {/* Clipped Prismatic Conic Rim + Crisp White Brain-Leaf Emblem Surface */}
      <div
        className={`relative w-full h-full ${currentIconDim.outerRounded} ${currentIconDim.rimPad} overflow-hidden shadow-[0_8px_22px_-5px_rgba(10,83,99,0.34)] flex items-center justify-center`}
      >
        {/* GPU-Only Rotating Conic Emerald-Teal Light Sweep Rim */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[45%] ${
            animated ? 'hl-logo-rim-spin' : ''
          }`}
          style={{
            background:
              'conic-gradient(from 0deg, #0A5363 0deg, #10B981 82deg, #A7F3D0 145deg, #2DD4BF 220deg, #059669 298deg, #0A5363 360deg)',
          }}
        />

        {/* Crisp White Inner Emblem Card (pure #FFFFFF + isolate keeps mix-blend-mode:screen strictly inside the logo lines) */}
        <div
          className={`relative z-10 w-full h-full ${currentIconDim.innerRounded} overflow-hidden !bg-white isolate flex items-center justify-center p-[1.5px]`}
        >
          <div className={`relative w-full h-full ${currentIconDim.innerRounded} overflow-hidden`}>
            <img
              src={logoImageSrc}
              alt="Hasib Learn Logo"
              width={currentIconDim.h}
              height={currentIconDim.h}
              className="relative z-10 w-full h-full object-contain"
              loading="eager"
              decoding="async"
            />

            {/* Pixel-Aligned On-Line Neural Brain & Leaf Impulse Overlay (Strictly Clipped Inside Lines via Screen Blend) */}
            {animated && (
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                style={{ mixBlendMode: 'screen' }}
                className="pointer-events-none absolute inset-0 z-20 w-full h-full"
              >
                <defs>
                  <linearGradient id={`hl-syn-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#CCFBF1" stopOpacity="0.98" />
                    <stop offset="50%" stopColor="#5EEAD4" stopOpacity="1" />
                    <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0.98" />
                  </linearGradient>
                  <filter id={`hl-glow-${uid}`} x="-15%" y="-15%" width="130%" height="130%">
                    <feGaussianBlur stdDeviation="0.9" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Subtle Inner-Line Bioluminescent Base Track */}
                {size !== 'xs' && (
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
                )}

                {/* Traveling Neural Axon Waves Confined Strictly Along PNG Brain & Leaf Strokes */}
                <g filter={size !== 'xs' ? `url(#hl-glow-${uid})` : undefined}>
                  {/* 1. Center Corpus Callosum Spine -> Lower Brain Spiral */}
                  <path
                    d="M 50 18 L 50 56 C 49.5 61.5, 44.5 64.5, 39.5 64.5 C 33.5 64.5, 30.5 59.5, 30.5 53.5 C 30.5 49, 34 47.5, 38 49.5 C 40.5 50.8, 40.5 54, 39.5 55.5"
                    fill="none"
                    stroke={`url(#hl-syn-${uid})`}
                    strokeWidth={size === 'xs' ? '2.8' : '2.4'}
                    strokeLinecap="round"
                    className="hl-brain-synapse-path"
                  />
                  {/* 2. Left Brain Outer Crown & Gyri Lobes */}
                  <path
                    d="M 49.5 17.5 C 44.5 12.5, 35 14.5, 30.8 19.5 C 24.5 23.5, 20 28.5, 20 35.5 C 16 39, 15.5 47.5, 19.5 52.5 C 23 56.5, 28 57, 31.5 55.5"
                    fill="none"
                    stroke="#99F6E4"
                    strokeWidth={size === 'xs' ? '2.7' : '2.3'}
                    strokeLinecap="round"
                    className="hl-brain-synapse-path-alt"
                  />
                  {/* 3. Left Inner Gyrus Hook & Mid-Left Fold */}
                  {size !== 'xs' && (
                    <>
                      <path
                        d="M 31 21 C 30.5 29.5, 34 35, 39.5 35.5 C 42 35.5, 42 29, 40.5 25.5"
                        fill="none"
                        stroke="#CCFBF1"
                        strokeWidth="2.1"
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
                    </>
                  )}
                  {/* 4. Right Brain Upper Crown & Inner Fold */}
                  <path
                    d="M 50.5 17.5 C 55.5 12.5, 64 14, 68 19.5 C 74.5 21, 77.5 25, 78.5 29.5"
                    fill="none"
                    stroke="#99F6E4"
                    strokeWidth={size === 'xs' ? '2.6' : '2.2'}
                    strokeLinecap="round"
                    className="hl-brain-synapse-path-alt"
                  />
                  {size !== 'xs' && (
                    <path
                      d="M 68 20 C 69 27, 66.5 32.5, 61.5 36.5 C 59 38.5, 57.5 41.5, 57.5 43 M 65.5 21 C 61.5 22.5, 59.5 25.5, 58.6 30.5"
                      fill="none"
                      stroke="#5EEAD4"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="hl-brain-synapse-bridge"
                    />
                  )}
                  {/* 5. Botanical Leaf Stem, Midrib Vein & Outer Contour */}
                  <path
                    d="M 48.5 69 C 45 76.5, 45 84, 50 86 C 55 84, 55 75.5, 55.5 70 C 57.5 66, 69 63.5, 75.5 56.5 C 81.5 50, 83.5 41, 82.5 31.5"
                    fill="none"
                    stroke="#6EE7B7"
                    strokeWidth={size === 'xs' ? '2.5' : '2.2'}
                    strokeLinecap="round"
                    className="hl-brain-leaf-path"
                  />
                  {size !== 'xs' && (
                    <path
                      d="M 49 69 C 54 65, 61 59, 68.5 50.5"
                      fill="none"
                      stroke="#A7F3D0"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      className="hl-brain-leaf-path"
                    />
                  )}
                </g>

                {/* Micro In-Line Synaptic Junction Sparks (Strictly Within Stroke Width) */}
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
                {size !== 'xs' && (
                  <>
                    <g className="hl-brain-node hl-brain-node-5">
                      <circle cx="67.8" cy="20" r="1.45" fill="#CCFBF1" />
                    </g>
                    <g className="hl-brain-node hl-brain-node-6">
                      <circle cx="55.5" cy="62.5" r="1.4" fill="#A7F3D0" />
                    </g>
                  </>
                )}
              </svg>
            )}

            {animated && (
              <div
                aria-hidden="true"
                className="hl-logo-sheen pointer-events-none absolute inset-y-0 z-30 w-1/2"
                style={{
                  background:
                    'linear-gradient(108deg, transparent 14%, rgba(255,255,255,0.74) 50%, transparent 86%)',
                }}
              />
            )}
          </div>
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
        className={`inline-flex items-center group ${onClick ? 'cursor-pointer' : ''} ${className}`}
      >
        {iconElement}
      </div>
    );
  }

  if (variant === 'vertical' || variant === 'full') {
    return (
      <div
        onClick={onClick}
        className={`inline-flex flex-col items-center text-center group ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
      >
        {iconElement}
        <div className="mt-2.5 space-y-0.5">
          <div className={`${currentTextSize.title} font-english leading-tight ${baseTextColor}`}>
            <span className="transition-colors duration-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-300">
              Hasib
            </span>{' '}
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
      className={`inline-flex items-center gap-2.5 group ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {iconElement}
      <div className="leading-tight text-left">
        <div className={`${currentTextSize.title} font-english ${baseTextColor}`}>
          <span className="transition-colors duration-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-300">
            Hasib
          </span>{' '}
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
