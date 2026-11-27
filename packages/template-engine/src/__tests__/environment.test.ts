import { describe, it, expect } from 'vitest';
import {
  resolveEnvironmentSettings,
  LIGHTING_PRESET_DEFINITIONS,
  BACKGROUND_PRESET_COLORS,
} from '../environment';
import type { EnvironmentConfig } from '@experience-platform/scene-schema';

describe('Environment and Lighting Engine', () => {
  it('resolves default warm lighting and warm-ivory background', () => {
    const config: EnvironmentConfig = {
      lightingPreset: 'warm',
      background: 'warm-ivory',
      musicEnabled: false,
      ambientVolume: 0.5,
    };

    const resolved = resolveEnvironmentSettings(config);
    expect(resolved.backgroundColor).toBe('#FAF8F5');
    expect(resolved.ambientLight.color).toBe('#F4ECE1');
    expect(resolved.keyLight.castShadow).toBe(true);
    expect(resolved.keyLight.intensity).toBeGreaterThan(1.0);
    expect(resolved.accentLights.length).toBeGreaterThan(0);
  });

  it('resolves gallery lighting with crisp neutral illumination', () => {
    const config: EnvironmentConfig = {
      lightingPreset: 'gallery',
      background: 'gallery-white',
      musicEnabled: false,
      ambientVolume: 0.5,
    };

    const resolved = resolveEnvironmentSettings(config);
    expect(resolved.backgroundColor).toBe('#FFFFFF');
    expect(resolved.keyLight.color).toBe('#FFFFFF');
    expect(resolved.keyLight.intensity).toBe(1.4);
  });

  it('resolves dramatic and candlelight presets', () => {
    const dramatic = resolveEnvironmentSettings({
      lightingPreset: 'dramatic',
      background: 'night-ambient',
      musicEnabled: false,
      ambientVolume: 0.5,
    });
    expect(dramatic.backgroundColor).toBe('#1A1816');
    expect(dramatic.ambientLight.intensity).toBeLessThan(0.4);

    const candle = resolveEnvironmentSettings({
      lightingPreset: 'candlelight',
      background: 'night-ambient',
      musicEnabled: false,
      ambientVolume: 0.5,
    });
    expect(candle.keyLight.color).toBe('#FFA852');
    expect(candle.accentLights.length).toBe(3);
  });

  it('all 5 lighting presets are valid and fully specified', () => {
    const presets = Object.keys(LIGHTING_PRESET_DEFINITIONS) as (keyof typeof LIGHTING_PRESET_DEFINITIONS)[];
    expect(presets).toHaveLength(5);
    for (const p of presets) {
      const def = LIGHTING_PRESET_DEFINITIONS[p];
      expect(def.ambientLight.intensity).toBeGreaterThan(0);
      expect(def.keyLight.intensity).toBeGreaterThan(0);
      expect(def.keyLight.position).toHaveLength(3);
      expect(def.fog.near).toBeLessThan(def.fog.far);
    }
  });

  it('all 4 background presets resolve to hex colors', () => {
    const bgKeys = Object.keys(BACKGROUND_PRESET_COLORS) as (keyof typeof BACKGROUND_PRESET_COLORS)[];
    expect(bgKeys).toHaveLength(4);
    for (const bg of bgKeys) {
      expect(BACKGROUND_PRESET_COLORS[bg]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});
