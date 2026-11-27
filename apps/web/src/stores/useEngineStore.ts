import { create } from 'zustand';
import type { LightingPreset } from '@experience-platform/scene-schema';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type CameraMode = 'first-person' | 'third-person';
export type ActiveEnvironment = 'memory-museum' | 'sandbox-arena';

export interface GraphicsPresetConfig {
  label: string;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  antialias: boolean;
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPresetConfig> = {
  low: {
    label: 'Low (Battery Saver)',
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 512,
    antialias: false,
  },
  medium: {
    label: 'Medium (Balanced)',
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 512,
    antialias: true,
  },
  high: {
    label: 'High (Architectural)',
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 1024,
    antialias: true,
  },
};

export interface InteractableTarget {
  id: string;
  label: string;
  description: string;
  distance: number;
}

export interface PlayerTelemetry {
  position: [number, number, number];
  isGrounded: boolean;
  speed: number;
  fps: number;
}

export interface EngineState {
  graphicsQuality: GraphicsQuality;
  cameraMode: CameraMode;
  isPointerLocked: boolean;
  isTouchDevice: boolean;
  engineReady: boolean;
  respawnNonce: number;
  telemetry: PlayerTelemetry;
  focusedInteractable: InteractableTarget | null;
  lastInteraction: (InteractableTarget & { timestamp: number }) | null;
  activeEnvironment: ActiveEnvironment;
  lightingPreset: LightingPreset;
  cameraDistance: number;

  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setCameraMode: (mode: CameraMode) => void;
  toggleCameraMode: () => void;
  setCameraDistance: (distance: number) => void;
  adjustCameraDistance: (delta: number) => void;
  setPointerLocked: (locked: boolean) => void;
  setTouchDevice: (isTouch: boolean) => void;
  setEngineReady: (ready: boolean) => void;
  triggerRespawn: () => void;
  updateTelemetry: (telemetry: PlayerTelemetry) => void;
  setFocusedInteractable: (target: InteractableTarget | null) => void;
  recordInteraction: (target: InteractableTarget) => void;
  clearLastInteraction: () => void;
  setActiveEnvironment: (activeEnvironment: ActiveEnvironment) => void;
  setLightingPreset: (lightingPreset: LightingPreset) => void;
  resetEngineState: () => void;
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

const initialTelemetry: PlayerTelemetry = {
  position: [0, 0, 7],
  isGrounded: false,
  speed: 0,
  fps: 0,
};

export const useEngineStore = create<EngineState>((set) => ({
  graphicsQuality: detectTouchDevice() ? 'medium' : 'high',
  cameraMode: 'third-person',
  isPointerLocked: false,
  isTouchDevice: detectTouchDevice(),
  engineReady: false,
  respawnNonce: 0,
  telemetry: initialTelemetry,
  focusedInteractable: null,
  lastInteraction: null,
  activeEnvironment: 'memory-museum',
  lightingPreset: 'warm',
  cameraDistance: 3.8,

  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  toggleCameraMode: () =>
    set((state) => ({
      cameraMode: state.cameraMode === 'first-person' ? 'third-person' : 'first-person',
    })),
  setCameraDistance: (cameraDistance) => set({ cameraDistance }),
  adjustCameraDistance: (delta) =>
    set((state) => ({
      cameraDistance: Math.max(1.6, Math.min(8.5, state.cameraDistance + delta)),
    })),
  setPointerLocked: (isPointerLocked) => set({ isPointerLocked }),
  setTouchDevice: (isTouchDevice) => set({ isTouchDevice }),
  setEngineReady: (engineReady) => set({ engineReady }),
  triggerRespawn: () => set((state) => ({ respawnNonce: state.respawnNonce + 1 })),
  updateTelemetry: (telemetry) => set({ telemetry }),
  setActiveEnvironment: (activeEnvironment) => set({ activeEnvironment }),
  setLightingPreset: (lightingPreset) => set({ lightingPreset }),
  setFocusedInteractable: (focusedInteractable) =>
    set((state) => {
      if (
        state.focusedInteractable?.id === focusedInteractable?.id &&
        Math.abs((state.focusedInteractable?.distance ?? 0) - (focusedInteractable?.distance ?? 0)) <
          0.05
      ) {
        return state;
      }
      return { focusedInteractable };
    }),
  recordInteraction: (target) =>
    set({
      lastInteraction: {
        ...target,
        timestamp: Date.now(),
      },
    }),
  clearLastInteraction: () => set({ lastInteraction: null }),
  resetEngineState: () =>
    set({
      cameraMode: 'first-person',
      isPointerLocked: false,
      engineReady: false,
      telemetry: initialTelemetry,
      focusedInteractable: null,
      lastInteraction: null,
      activeEnvironment: 'memory-museum',
      lightingPreset: 'warm',
    }),
}));
