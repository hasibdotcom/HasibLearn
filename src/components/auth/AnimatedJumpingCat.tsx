import React, { useState, useEffect, useRef } from 'react';

/**
 * True Photorealistic Living Cat Animation
 * - Absolutely NO shape, NO box, NO frame, NO border, NO background card.
 * - Multi-frame authentic Turkish Angora white cat with sapphire-blue eyes:
 *   * True 4-legged quadruped feline gait cycle (walk_1, walk_3, walk_2)
 *   * Alert standing idle (stand_idle)
 *   * Natural relaxed eye blink & head look-around (blink_look)
 *   * Anatomical crouch & hock compression before jump (crouch)
 *   * Extended airborne leap in mid-air (leap)
 *   * Four-paw shock-absorbing landing cushion (land_cushion)
 * - 10-Second Master Biological Cycle:
 *   1. Walks right with genuine paw steps and synchronized ground movement (0.0s - 3.2s)
 *   2. Stops, stands alert, then relaxes to look around and blink blue eyes (3.2s - 4.8s)
 *   3. Turns smoothly around to face left (4.8s - 5.0s)
 *   4. Walks left toward the center spotlight (5.0s - 7.8s)
 *   5. Centers beneath the swinging lamp, crouches low in jump anticipation (7.8s - 8.4s)
 *   6. Explosive jump leap! Body stretches in flight under emerald light (8.4s - 9.2s)
 *   7. Lands softly on all 4 cushioned paws, absorbing impact (9.2s - 9.7s)
 *   8. Rebounds to standing stance and repeats the 10-second cycle (9.7s - 10.0s)
 * - Contact shadow detaches, fades, and diffuses during jump; darkens on landing.
 * - Preloaded 60fps frame switcher with zero lag, zero flicker, and zero layout shift.
 */

type CatFrameKey =
  | 'walk_1'
  | 'walk_2'
  | 'walk_3'
  | 'stand_idle'
  | 'blink_look'
  | 'crouch'
  | 'leap'
  | 'land_cushion';

const FRAME_PATHS: Record<CatFrameKey, string> = {
  walk_1: '/assets/cat_frames/walk_1.png',
  walk_2: '/assets/cat_frames/walk_2.png',
  walk_3: '/assets/cat_frames/walk_3.png',
  stand_idle: '/assets/cat_frames/stand_idle.png',
  blink_look: '/assets/cat_frames/blink_look.png',
  crouch: '/assets/cat_frames/crouch.png',
  leap: '/assets/cat_frames/leap.png',
  land_cushion: '/assets/cat_frames/land_cushion.png',
};

const MASTER_DURATION = 10000; // 10 seconds master cycle

export const AnimatedJumpingCat: React.FC<{ className?: string }> = ({ className = '' }) => {
  // Preload state
  const [framesLoaded, setFramesLoaded] = useState(false);
  const [activeFrame, setActiveFrame] = useState<CatFrameKey>('stand_idle');
  const [transformState, setTransformState] = useState({
    x: 0,
    y: 0,
    scaleX: 1,
    shadowScale: 1,
    shadowOpacity: 0.65,
    shadowBlur: 4,
  });

  const requestRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const isHiddenRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);

  // 1. Preload all 8 high-resolution transparent frames
  useEffect(() => {
    let loadedCount = 0;
    const totalFrames = Object.keys(FRAME_PATHS).length;
    const images: HTMLImageElement[] = [];

    Object.values(FRAME_PATHS).forEach((src) => {
      const img = new Image();
      img.src = src;
      img.onload = img.onerror = () => {
        loadedCount++;
        if (loadedCount >= totalFrames) {
          setFramesLoaded(true);
        }
      };
      images.push(img);
    });

    // Check explicit in-app reduced-motion accessibility setting
    if (document.documentElement.classList.contains('hl-reduce-motion')) {
      reducedMotionRef.current = true;
    }

    // Monitor document visibility
    const handleVisibilityChange = () => {
      isHiddenRef.current = document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  // 2. High-performance 60fps Quadruped Biological Animation Loop
  useEffect(() => {
    if (!framesLoaded) return;

    if (reducedMotionRef.current) {
      setActiveFrame('stand_idle');
      setTransformState({
        x: 0,
        y: 0,
        scaleX: 1,
        shadowScale: 1,
        shadowOpacity: 0.65,
        shadowBlur: 4,
      });
      return;
    }

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      if (isHiddenRef.current) {
        requestRef.current = requestAnimationFrame(animate);
        return;
      }

      const elapsed = (timestamp - startTimeRef.current) % MASTER_DURATION;

      let currentFrame: CatFrameKey = 'stand_idle';
      let x = 0;
      let y = 0;
      let scaleX = 1;
      let shadowScale = 1;
      let shadowOpacity = 0.65;
      let shadowBlur = 4;

      // =====================================================================
      // Phase 1: Walk to the right (0.0s to 3.2s)
      // =====================================================================
      if (elapsed < 3200) {
        const walkProgress = elapsed / 3200;
        x = -40 + walkProgress * 70; // -40px to +30px
        scaleX = 1; // Facing right

        // Step phase: 400ms per paw stride
        const stepCycle = (elapsed % 800) / 800;
        if (stepCycle < 0.25) {
          currentFrame = 'walk_1';
        } else if (stepCycle < 0.5) {
          currentFrame = 'walk_3';
        } else if (stepCycle < 0.75) {
          currentFrame = 'walk_2';
        } else {
          currentFrame = 'walk_3';
        }

        shadowScale = 1;
        shadowOpacity = 0.65;
        shadowBlur = 4;
      }
      // =====================================================================
      // Phase 2: Stand & Look around (3.2s to 4.8s)
      // =====================================================================
      else if (elapsed < 4800) {
        x = 30;
        scaleX = 1;

        if (elapsed < 3900) {
          // Standing alert
          currentFrame = 'stand_idle';
        } else {
          // Relaxed slow blink & curious look around
          currentFrame = 'blink_look';
        }

        shadowScale = 1;
        shadowOpacity = 0.65;
        shadowBlur = 4;
      }
      // =====================================================================
      // Phase 3: Smooth turn facing left (4.8s to 5.0s)
      // =====================================================================
      else if (elapsed < 5000) {
        x = 30;
        currentFrame = 'stand_idle';
        const turnProgress = (elapsed - 4800) / 200;
        scaleX = 1 - turnProgress * 2; // Smoothly flips from +1 to -1

        shadowScale = 1;
        shadowOpacity = 0.65;
        shadowBlur = 4;
      }
      // =====================================================================
      // Phase 4: Walk to the left towards center (5.0s to 7.8s)
      // =====================================================================
      else if (elapsed < 7800) {
        const returnProgress = (elapsed - 5000) / 2800;
        x = 30 - returnProgress * 30; // +30px back to 0px (center under lamp)
        scaleX = -1; // Facing left

        const stepCycle = ((elapsed - 5000) % 800) / 800;
        if (stepCycle < 0.25) {
          currentFrame = 'walk_1';
        } else if (stepCycle < 0.5) {
          currentFrame = 'walk_3';
        } else if (stepCycle < 0.75) {
          currentFrame = 'walk_2';
        } else {
          currentFrame = 'walk_3';
        }

        shadowScale = 1;
        shadowOpacity = 0.65;
        shadowBlur = 4;
      }
      // =====================================================================
      // Phase 5: Center beneath lamp & Crouch in jump anticipation (7.8s to 8.4s)
      // =====================================================================
      else if (elapsed < 8400) {
        x = 0;
        scaleX = 1;
        currentFrame = 'crouch'; // Lowered chest, tensed hind hocks
        y = 3;

        shadowScale = 1.15;
        shadowOpacity = 0.85;
        shadowBlur = 3;
      }
      // =====================================================================
      // Phase 6: Explosive Mid-Air Jump Leap (8.4s to 9.2s)
      // =====================================================================
      else if (elapsed < 9200) {
        const jumpProgress = (elapsed - 8400) / 800; // 0 to 1
        currentFrame = 'leap'; // Stretched body, paws reaching in flight!
        scaleX = 1;

        // Smooth parabolic height trajectory up to -62px at apex
        const jumpArc = Math.sin(jumpProgress * Math.PI);
        y = -jumpArc * 62;

        // Shadow detaches, shrinks, and diffuses as cat ascends
        shadowScale = Math.max(0.38, 1.15 - jumpArc * 0.75);
        shadowOpacity = Math.max(0.16, 0.85 - jumpArc * 0.68);
        shadowBlur = 3 + jumpArc * 7;
      }
      // =====================================================================
      // Phase 7: Four-Paw Shock-Absorbing Landing Cushion (9.2s to 9.7s)
      // =====================================================================
      else if (elapsed < 9700) {
        x = 0;
        y = 2; // Slight compression squash
        scaleX = 1;
        currentFrame = 'land_cushion'; // Legs flexed absorbing impact

        shadowScale = 1.22;
        shadowOpacity = 0.9;
        shadowBlur = 3;
      }
      // =====================================================================
      // Phase 8: Rebound & Return to Neutral Standing (9.7s to 10.0s)
      // =====================================================================
      else {
        x = 0;
        y = 0;
        scaleX = 1;
        currentFrame = 'stand_idle';

        shadowScale = 1.0;
        shadowOpacity = 0.65;
        shadowBlur = 4;
      }

      setActiveFrame(currentFrame);
      setTransformState({
        x,
        y,
        scaleX,
        shadowScale,
        shadowOpacity,
        shadowBlur,
      });

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [framesLoaded]);

  return (
    <div
      className={`relative w-full flex flex-col items-center justify-end select-none pointer-events-none overflow-visible ${className}`}
      style={{ minHeight: '230px', background: 'transparent' }}
    >
      {/* Dynamic Emerald Ambient Light Reaction on White Fur */}
      <style>{`
        @keyframes furEmeraldAtmosphere {
          0%, 100% {
            filter: drop-shadow(0 0 10px rgba(52, 211, 153, 0.35));
          }
          50% {
            filter: drop-shadow(0 0 16px rgba(52, 211, 153, 0.5));
          }
        }
        .animate-fur-atmosphere {
          animation: furEmeraldAtmosphere 5.5s ease-in-out infinite;
        }
      `}</style>

      {/* ===================================================================== */}
      {/* 1. LIVING CAT BODY (NO BOX, NO FRAME, NO BORDER, NO CARD, CAT ONLY)    */}
      {/* ===================================================================== */}
      <div
        className="relative z-10 transition-transform duration-75 ease-out animate-fur-atmosphere"
        style={{
          transform: `translateX(${transformState.x}px) translateY(${transformState.y}px) scaleX(${transformState.scaleX})`,
          transformOrigin: 'bottom center',
          willChange: 'transform',
        }}
      >
        <div className="relative w-44 h-44 sm:w-50 sm:h-50 flex items-end justify-center">
          {/* Pre-stacked transparent frames - strictly no border or box */}
          {(Object.keys(FRAME_PATHS) as CatFrameKey[]).map((frameKey) => (
            <img
              key={frameKey}
              src={FRAME_PATHS[frameKey]}
              alt={`Cat ${frameKey}`}
              className="absolute bottom-0 w-42 h-42 sm:w-48 sm:h-48 object-contain pointer-events-none"
              style={{
                opacity: activeFrame === frameKey ? 1 : 0,
                visibility: activeFrame === frameKey ? 'visible' : 'hidden',
                transition: 'opacity 60ms linear',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                boxShadow: 'none',
              }}
            />
          ))}

          {/* Fallback while preloading */}
          {!framesLoaded && (
            <img
              src="/assets/cat_frames/stand_idle.png"
              alt="Cat Standing"
              className="w-42 h-42 sm:w-48 sm:h-48 object-contain pointer-events-none"
              style={{ background: 'transparent', border: 'none' }}
            />
          )}

          {/* Subtle natural emerald light beam sheen falling on head & back */}
          <div
            className="absolute inset-x-4 top-2 h-2/3 pointer-events-none z-20 opacity-30"
            style={{
              background:
                'radial-gradient(ellipse at 50% 15%, rgba(52, 211, 153, 0.75) 0%, rgba(16, 185, 129, 0.22) 45%, transparent 75%)',
              mixBlendMode: 'screen',
            }}
          />
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. SYNCHRONIZED REALISTIC GROUND CONTACT SHADOW                        */}
      {/* ===================================================================== */}
      <div
        className="relative -mt-3.5 w-full flex items-center justify-center pointer-events-none"
        style={{
          transform: `translateX(${transformState.x}px)`,
          transition: 'transform 75ms ease-out',
        }}
      >
        <div
          className="relative flex items-center justify-center"
          style={{
            transform: `scale(${transformState.shadowScale})`,
            opacity: transformState.shadowOpacity,
            filter: `blur(${transformState.shadowBlur}px)`,
            transition: 'transform 75ms ease-out, opacity 75ms ease-out, filter 75ms ease-out',
            willChange: 'transform, opacity, filter',
          }}
        >
          {/* Subtle emerald ground bounce */}
          <div className="absolute w-32 h-4 rounded-full bg-emerald-500/22 blur-md pointer-events-none" />
          {/* Contact shadow beneath paws */}
          <div className="w-28 sm:w-34 h-3.5 rounded-full bg-black/95 pointer-events-none" />
        </div>
      </div>
    </div>
  );
};
