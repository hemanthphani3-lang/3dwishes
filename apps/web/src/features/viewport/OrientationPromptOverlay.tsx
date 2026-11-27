import { useState, useEffect } from 'react';
import { Smartphone, RotateCw, Maximize2 } from 'lucide-react';
import { useEngineStore } from '../../stores/useEngineStore';

export interface OrientationPromptOverlayProps {
  /** Force prompt visibility for testing or preview */
  forceShow?: boolean;
}

/**
 * Mobile Landscape Orientation Prompt Overlay.
 * Designed for BGMI / Free Fire style horizontal gameplay.
 * Detects mobile portrait orientation and encourages the visitor
 * to rotate their phone to landscape for full panoramic 3D walkthrough.
 */
export function OrientationPromptOverlay({ forceShow = false }: OrientationPromptOverlayProps) {
  const isTouchDevice = useEngineStore((s) => s.isTouchDevice);
  const [isPortrait, setIsPortrait] = useState(false);
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      if (typeof window === 'undefined') return;

      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent || ''
      );
      const isMobileSize = Math.min(window.innerWidth, window.innerHeight) <= 768;

      const mobile = isTouchDevice || hasTouch || isMobileUA || isMobileSize;
      setIsMobileDevice(mobile);

      // Portrait: height is strictly greater than width
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortrait(portrait);
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, [isTouchDevice]);

  const handleRequestLandscape = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      if (screen.orientation && 'lock' in screen.orientation) {
        await (screen.orientation as unknown as { lock: (orientation: string) => Promise<void> }).lock('landscape');
      }
    } catch {
      // Some mobile browsers require native PWA installation to lock orientation;
      // the visual prompt guides the physical turn.
    }
  };

  const shouldShow = forceShow || (!isDismissed && isMobileDevice && isPortrait);
  if (!shouldShow) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rotate device to landscape"
      className="fixed inset-0 z-[9999] bg-neutral-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center select-none animate-in fade-in duration-300"
    >
      {/* Decorative ambient glow */}
      <div className="absolute w-72 h-72 rounded-full bg-terracotta-600/20 blur-3xl pointer-events-none" />

      {/* Rotating Phone Animation */}
      <div className="relative mb-8 flex items-center justify-center">
        <div className="w-24 h-24 rounded-3xl bg-neutral-900 border border-white/10 shadow-2xl flex items-center justify-center">
          <div className="relative animate-pulse">
            <Smartphone className="w-14 h-14 text-terracotta-400 rotate-90 transform transition-transform duration-700" />
            <RotateCw className="w-6 h-6 text-amber-400 absolute -top-2 -right-2 animate-spin-slow" />
          </div>
        </div>
      </div>

      {/* Header & Description */}
      <div className="max-w-xs space-y-2 relative z-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-terracotta-900/60 border border-terracotta-500/40 text-terracotta-300 text-[11px] font-semibold uppercase tracking-wider">
          <span>Console Mobile Mode</span>
        </div>

        <h2 className="font-serif text-xl sm:text-2xl font-bold text-white tracking-tight">
          Rotate Device to Landscape
        </h2>

        <p className="text-xs text-neutral-300 leading-relaxed font-sans">
          For the panoramic 3D museum walkthrough (similar to BGMI &amp; Free Fire), please rotate your screen horizontally.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="mt-8 flex flex-col gap-3 w-full max-w-xs relative z-10">
        <button
          type="button"
          onClick={handleRequestLandscape}
          className="w-full py-3.5 px-5 rounded-2xl bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-xl border border-white/20 active:scale-95 transition-all cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
          <span>Enter Landscape Fullscreen</span>
        </button>

        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          className="py-2 text-[11px] text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer"
        >
          Continue in portrait anyway
        </button>
      </div>

      {/* Bottom Hint */}
      <div className="absolute bottom-6 text-[10px] text-neutral-400 font-mono">
        Turn phone sideways 🔄
      </div>
    </div>
  );
}
