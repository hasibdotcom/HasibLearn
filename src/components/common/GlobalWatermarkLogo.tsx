import React from 'react';
import { createPortal } from 'react-dom';

/**
 * Fixed viewport-centered translucent app logo watermark visible across
 * every screen, page, and modal without moving on scroll or blocking taps.
 */
export const GlobalWatermarkLogo: React.FC = () => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[99990] pointer-events-none select-none flex items-center justify-center overflow-hidden"
    >
      <img
        src="/assets/branding/hasiblearn-logo-icon.png?v=20261205"
        alt=""
        draggable={false}
        className="w-[190px] h-[190px] sm:w-[235px] sm:h-[235px] object-contain opacity-[0.075] mix-blend-multiply dark:invert dark:mix-blend-screen dark:opacity-[0.07] select-none pointer-events-none"
      />
    </div>,
    document.body
  );
};
