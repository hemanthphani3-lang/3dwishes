import type {
  BackgroundPreset,
  EnvironmentConfig,
  LightingPreset,
} from '@experience-platform/scene-schema';

export interface LightDescriptor {
  color: string;
  intensity: number;
  position: [number, number, number];
  castShadow?: boolean;
  shadowMapSize?: number;
  shadowBias?: number;
}

export interface PointLightDescriptor {
  color: string;
  intensity: number;
  position: [number, number, number];
  distance?: number;
  decay?: number;
}

export interface FogDescriptor {
  color: string;
  near: number;
  far: number;
}

export interface ResolvedEnvironmentSettings {
  backgroundColor: string;
  ambientLight: {
    color: string;
    intensity: number;
  };
  keyLight: LightDescriptor;
  fillLight: LightDescriptor;
  accentLights: PointLightDescriptor[];
  fog: FogDescriptor;
  exposure: number;
}

export const LIGHTING_PRESET_DEFINITIONS: Record<LightingPreset, Omit<ResolvedEnvironmentSettings, 'backgroundColor'>> = {
  warm: {
    ambientLight: {
      color: '#F4ECE1',
      intensity: 0.65,
    },
    keyLight: {
      color: '#FFF2DD',
      intensity: 1.2,
      position: [8, 14, 10],
      castShadow: true,
      shadowMapSize: 2048,
      shadowBias: -0.0001,
    },
    fillLight: {
      color: '#D8C9B4',
      intensity: 0.45,
      position: [-8, 10, -6],
      castShadow: false,
    },
    accentLights: [
      { color: '#FFE6BA', intensity: 0.8, position: [0, 4, 0], distance: 15, decay: 2 },
      { color: '#FFE6BA', intensity: 0.6, position: [0, 4, -12], distance: 15, decay: 2 },
    ],
    fog: {
      color: '#FAF8F5',
      near: 20,
      far: 65,
    },
    exposure: 1.05,
  },

  gallery: {
    ambientLight: {
      color: '#F0F2F5',
      intensity: 0.55,
    },
    keyLight: {
      color: '#FFFFFF',
      intensity: 1.4,
      position: [6, 16, 8],
      castShadow: true,
      shadowMapSize: 2048,
      shadowBias: -0.0001,
    },
    fillLight: {
      color: '#D5DDE5',
      intensity: 0.5,
      position: [-6, 12, -6],
      castShadow: false,
    },
    accentLights: [
      { color: '#FFFFFF', intensity: 1.0, position: [0, 5, -6], distance: 18, decay: 2 },
    ],
    fog: {
      color: '#FFFFFF',
      near: 25,
      far: 75,
    },
    exposure: 1.0,
  },

  dramatic: {
    ambientLight: {
      color: '#2A2420',
      intensity: 0.25,
    },
    keyLight: {
      color: '#FFDEC0',
      intensity: 1.8,
      position: [4, 12, 6],
      castShadow: true,
      shadowMapSize: 2048,
      shadowBias: -0.0001,
    },
    fillLight: {
      color: '#4A3B32',
      intensity: 0.2,
      position: [-5, 8, -4],
      castShadow: false,
    },
    accentLights: [
      { color: '#C8A97E', intensity: 1.5, position: [0, 3.5, -4.5], distance: 8, decay: 2 },
    ],
    fog: {
      color: '#1A1816',
      near: 12,
      far: 45,
    },
    exposure: 1.15,
  },

  neutral: {
    ambientLight: {
      color: '#E8E8E8',
      intensity: 0.7,
    },
    keyLight: {
      color: '#FFFFFF',
      intensity: 1.1,
      position: [10, 15, 10],
      castShadow: true,
      shadowMapSize: 2048,
      shadowBias: -0.0001,
    },
    fillLight: {
      color: '#CCCCCC',
      intensity: 0.5,
      position: [-10, 10, -10],
      castShadow: false,
    },
    accentLights: [],
    fog: {
      color: '#EAE8E4',
      near: 25,
      far: 70,
    },
    exposure: 1.0,
  },

  candlelight: {
    ambientLight: {
      color: '#3B2414',
      intensity: 0.35,
    },
    keyLight: {
      color: '#FFA852',
      intensity: 1.0,
      position: [3, 8, 4],
      castShadow: true,
      shadowMapSize: 1024,
      shadowBias: -0.0001,
    },
    fillLight: {
      color: '#5E2B12',
      intensity: 0.3,
      position: [-3, 6, -3],
      castShadow: false,
    },
    accentLights: [
      { color: '#FF9436', intensity: 1.2, position: [-4, 2.2, 0], distance: 10, decay: 2 },
      { color: '#FF9436', intensity: 1.2, position: [4, 2.2, 0], distance: 10, decay: 2 },
      { color: '#FF9436', intensity: 1.4, position: [0, 2.5, -6], distance: 12, decay: 2 },
    ],
    fog: {
      color: '#24140A',
      near: 10,
      far: 40,
    },
    exposure: 1.2,
  },
};

export const BACKGROUND_PRESET_COLORS: Record<BackgroundPreset, string> = {
  'warm-ivory': '#FAF8F5',
  'gallery-white': '#FFFFFF',
  'night-ambient': '#1A1816',
  'neutral': '#ECE8E1',
};

/**
 * Resolves full lighting and background specifications from scene environment config
 */
export function resolveEnvironmentSettings(env: EnvironmentConfig): ResolvedEnvironmentSettings {
  const lighting = LIGHTING_PRESET_DEFINITIONS[env.lightingPreset] || LIGHTING_PRESET_DEFINITIONS.warm;
  const backgroundColor = BACKGROUND_PRESET_COLORS[env.background] || BACKGROUND_PRESET_COLORS['warm-ivory'];

  return {
    ...lighting,
    backgroundColor,
  };
}
