import { useState, useEffect } from 'react';

export interface VisualViewportState {
  width: number;
  height: number;
  offsetTop: number;
  offsetLeft: number;
  isKeyboardOpen: boolean;
}

export function getVisualViewportSnapshot(): VisualViewportState {
  if (typeof window === 'undefined') {
    return {
      width: 375,
      height: 812,
      offsetTop: 0,
      offsetLeft: 0,
      isKeyboardOpen: false,
    };
  }

  const vv = window.visualViewport;
  if (vv) {
    const layoutHeight = window.innerHeight || document.documentElement.clientHeight || vv.height;
    const isKeyboardOpen = layoutHeight - vv.height > 120;
    return {
      width: vv.width,
      height: vv.height,
      offsetTop: vv.offsetTop,
      offsetLeft: vv.offsetLeft,
      isKeyboardOpen,
    };
  }

  return {
    width: window.innerWidth,
    height: window.innerHeight,
    offsetTop: 0,
    offsetLeft: 0,
    isKeyboardOpen: false,
  };
}

/**
 * Tracks the active visual viewport (accurately shrinks when Android/iOS soft keyboard opens).
 */
export function useVisualViewport(enabled: boolean = true): VisualViewportState {
  const [viewport, setViewport] = useState<VisualViewportState>(() =>
    getVisualViewportSnapshot()
  );

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    let rafId = 0;
    const update = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const next = getVisualViewportSnapshot();
        setViewport((prev) => {
          if (
            prev.width === next.width &&
            prev.height === next.height &&
            prev.offsetTop === next.offsetTop &&
            prev.offsetLeft === next.offsetLeft &&
            prev.isKeyboardOpen === next.isKeyboardOpen
          ) {
            return prev;
          }
          return next;
        });
      });
    };

    update();

    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', update);
      vv.addEventListener('scroll', update);
    }
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (vv) {
        vv.removeEventListener('resize', update);
        vv.removeEventListener('scroll', update);
      }
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [enabled]);

  return viewport;
}
