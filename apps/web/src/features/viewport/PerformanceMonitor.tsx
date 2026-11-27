import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useEngineStore } from '../../stores/useEngineStore';

export interface PerformanceMonitorProps {
  /** Target minimum framerate before scaling down DPR (default: 28) */
  lowFpsThreshold?: number;
  /** High framerate threshold before recovering DPR (default: 55) */
  highFpsThreshold?: number;
  /** Minimum allowed pixel ratio under heavy load (default: 0.85) */
  minDpr?: number;
  /** Maximum allowed pixel ratio (default: 2.0 or devicePixelRatio) */
  maxDpr?: number;
  /** Callback fired whenever Dynamic Resolution Scaling modifies DPR */
  onDprChange?: (newDpr: number, currentFps: number) => void;
  /** Enable automatic Dynamic Resolution Scaling (default: true) */
  enableDRS?: boolean;
}

/**
 * Dynamic Resolution Scaling (DRS) & WebGL Performance Monitor.
 * Mounts inside a Three.js <Canvas> tree.
 * Automatically steps down render resolution if mobile or low-end GPU
 * drops below 28 FPS for 3 consecutive seconds.
 */
export function PerformanceMonitor({
  lowFpsThreshold = 28,
  highFpsThreshold = 55,
  minDpr = 0.85,
  maxDpr,
  onDprChange,
  enableDRS = true,
}: PerformanceMonitorProps) {
  const { gl } = useThree();
  const updateTelemetry = useEngineStore((s) => s.updateTelemetry);
  const telemetry = useEngineStore((s) => s.telemetry);

  const effectiveMaxDpr =
    maxDpr ?? (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1.5);

  const currentDprRef = useRef<number>(effectiveMaxDpr);
  const consecutiveLowFpsSeconds = useRef<number>(0);
  const consecutiveHighFpsSeconds = useRef<number>(0);
  const frameCount = useRef<number>(0);
  const lastTimeRef = useRef<number>(performance.now());
  const fpsRef = useRef<number>(60);

  // Initialize DPR on mount
  useEffect(() => {
    gl.setPixelRatio(currentDprRef.current);
  }, [gl]);

  useFrame(() => {
    frameCount.current += 1;
    const now = performance.now();
    const elapsed = now - lastTimeRef.current;

    // Evaluate moving average FPS every ~1000ms
    if (elapsed >= 1000) {
      const calculatedFps = Math.round((frameCount.current * 1000) / elapsed);
      fpsRef.current = calculatedFps;
      frameCount.current = 0;
      lastTimeRef.current = now;

      // Update engine store telemetry (safely without heavy allocations)
      updateTelemetry({
        ...telemetry,
        fps: calculatedFps,
      });

      if (enableDRS) {
        if (calculatedFps < lowFpsThreshold) {
          consecutiveLowFpsSeconds.current += 1;
          consecutiveHighFpsSeconds.current = 0;

          // If under 28 FPS for 3 consecutive seconds, scale down DPR
          if (consecutiveLowFpsSeconds.current >= 3) {
            consecutiveLowFpsSeconds.current = 0;

            if (currentDprRef.current > minDpr) {
              const nextDpr = Math.max(
                minDpr,
                Math.round((currentDprRef.current - 0.25) * 100) / 100
              );
              if (nextDpr !== currentDprRef.current) {
                currentDprRef.current = nextDpr;
                gl.setPixelRatio(nextDpr);
                onDprChange?.(nextDpr, calculatedFps);
              }
            }
          }
        } else if (calculatedFps >= highFpsThreshold) {
          consecutiveHighFpsSeconds.current += 1;
          consecutiveLowFpsSeconds.current = 0;

          // If sustained high FPS for 10 seconds, gently recover DPR towards max
          if (consecutiveHighFpsSeconds.current >= 10) {
            consecutiveHighFpsSeconds.current = 0;

            if (currentDprRef.current < effectiveMaxDpr) {
              const nextDpr = Math.min(
                effectiveMaxDpr,
                Math.round((currentDprRef.current + 0.25) * 100) / 100
              );
              if (nextDpr !== currentDprRef.current) {
                currentDprRef.current = nextDpr;
                gl.setPixelRatio(nextDpr);
                onDprChange?.(nextDpr, calculatedFps);
              }
            }
          }
        } else {
          // Steady middle ground
          consecutiveLowFpsSeconds.current = 0;
          consecutiveHighFpsSeconds.current = 0;
        }
      }
    }
  });

  return null;
}

/**
 * Utility function to compute Dynamic Resolution Scaling step manually
 * (Used for deterministic testing and headless benchmarking).
 */
export function calculateDrsAdjustment(
  currentDpr: number,
  fps: number,
  consecutiveLowCount: number,
  minDpr = 0.85,
  _maxDpr = 2.0
): { nextDpr: number; newLowCount: number } {
  if (fps < 28) {
    const updatedCount = consecutiveLowCount + 1;
    if (updatedCount >= 3) {
      const nextDpr = Math.max(minDpr, Math.round((currentDpr - 0.25) * 100) / 100);
      return { nextDpr, newLowCount: 0 };
    }
    return { nextDpr: currentDpr, newLowCount: updatedCount };
  }

  return { nextDpr: currentDpr, newLowCount: 0 };
}
