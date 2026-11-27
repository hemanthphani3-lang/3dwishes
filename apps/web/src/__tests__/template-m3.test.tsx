import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SceneObjectFactory, resolveEnvironmentSettings } from '@experience-platform/template-engine';
import { defaultMemoryMuseumScene, MUSEUM_ARCHITECTURE } from '@experience-platform/template-memory-museum';
import { useEngineStore } from '../stores/useEngineStore';
import { EngineHUD } from '../features/engine/EngineHUD';
import { memoryMuseumShowcaseScene } from '../features/engine/MemoryMuseumArena';

// Mock Three.js Canvas and R3F components that require WebGL contexts in JSDOM
vi.mock('@react-three/fiber', async () => {
  const actual = await vi.importActual('@react-three/fiber');
  return {
    ...actual,
    Canvas: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="mock-r3f-canvas">{children}</div>
    ),
    useFrame: vi.fn(),
    useThree: () => ({
      camera: {},
      scene: { children: [] },
      gl: {},
    }),
  };
});

vi.mock('@react-three/rapier', () => ({
  Physics: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="mock-rapier-physics">{children}</div>
  ),
  RigidBody: ({ children, position, userData }: any) => (
    <div data-testid="mock-rigidbody" data-position={JSON.stringify(position)} {...userData}>
      {children}
    </div>
  ),
  CuboidCollider: () => <div data-testid="mock-cuboid-collider" />,
}));

vi.mock('@react-three/drei', () => ({
  OrbitControls: () => <div data-testid="mock-orbit-controls" />,
  Grid: () => <div data-testid="mock-grid" />,
  Text: ({ children }: any) => <div data-testid="mock-text">{children}</div>,
}));

describe('M3: Template Engine & Object Registry Architecture', () => {
  beforeEach(() => {
    useEngineStore.getState().resetEngineState();
  });

  it('validates default Memory Museum scene conforms to schema and architecture', () => {
    expect(defaultMemoryMuseumScene.schemaVersion).toBe(1);
    expect(defaultMemoryMuseumScene.template.slug).toBe('memory-museum');
    expect(defaultMemoryMuseumScene.environment.lightingPreset).toBe('warm');
    expect(defaultMemoryMuseumScene.spawn.position).toBeDefined();
    expect(MUSEUM_ARCHITECTURE.dimensions.width).toBe(20);
    expect(MUSEUM_ARCHITECTURE.dimensions.length).toBe(32);
    expect(MUSEUM_ARCHITECTURE.columns.length).toBe(6);
  });

  it('SceneObjectFactory instantiates all 6 object types with valid schemas', () => {
    const types = [
      'photo-frame',
      'text-plaque',
      'memory-wall',
      'audio-player',
      'welcome-board',
      'decorative-object',
    ] as const;

    for (const type of types) {
      const obj = SceneObjectFactory.createDefaultObject(type);
      expect(obj.id).toBeTruthy();
      expect(obj.type).toBe(type);
      expect(obj.transform.scale).toEqual([1, 1, 1]);

      const val = SceneObjectFactory.validateObject(obj);
      expect(val.success).toBe(true);
      expect(val.error).toBeUndefined();
    }
  });

  it('showcase scene contains all 6 object types and valid transforms', () => {
    const objectTypesPresent = new Set(memoryMuseumShowcaseScene.objects.map((o) => o.type));
    expect(objectTypesPresent.has('welcome-board')).toBe(true);
    expect(objectTypesPresent.has('photo-frame')).toBe(true);
    expect(objectTypesPresent.has('text-plaque')).toBe(true);
    expect(objectTypesPresent.has('memory-wall')).toBe(true);
    expect(objectTypesPresent.has('audio-player')).toBe(true);
    expect(objectTypesPresent.has('decorative-object')).toBe(true);
    expect(memoryMuseumShowcaseScene.objects.length).toBeGreaterThanOrEqual(10);
  });

  it('resolves environment lighting settings predictably across presets', () => {
    const warm = resolveEnvironmentSettings({
      lightingPreset: 'warm',
      background: 'warm-ivory',
      musicEnabled: false,
      ambientVolume: 0.5,
    });
    expect(warm.backgroundColor).toBe('#FAF8F5');
    expect(warm.keyLight.castShadow).toBe(true);

    const dramatic = resolveEnvironmentSettings({
      lightingPreset: 'dramatic',
      background: 'night-ambient',
      musicEnabled: false,
      ambientVolume: 0.5,
    });
    expect(dramatic.backgroundColor).toBe('#1A1816');
    expect(dramatic.ambientLight.intensity).toBeLessThan(0.3);

    const candle = resolveEnvironmentSettings({
      lightingPreset: 'candlelight',
      background: 'night-ambient',
      musicEnabled: false,
      ambientVolume: 0.5,
    });
    expect(candle.accentLights.length).toBe(3);
  });

  it('EngineHUD allows switching between Memory Museum and Sandbox Arena, and changing lighting preset', () => {
    render(
      <MemoryRouter>
        <EngineHUD />
      </MemoryRouter>
    );

    // Initial state: memory-museum
    expect(useEngineStore.getState().activeEnvironment).toBe('memory-museum');
    expect(screen.getByLabelText(/active 3d environment/i)).toHaveValue('memory-museum');

    // Switch lighting preset to dramatic
    const lightingSelect = screen.getByLabelText(/lighting preset/i);
    expect(lightingSelect).toBeInTheDocument();
    fireEvent.change(lightingSelect, { target: { value: 'dramatic' } });
    expect(useEngineStore.getState().lightingPreset).toBe('dramatic');

    // Switch to Sandbox Arena
    const envSelect = screen.getByLabelText(/active 3d environment/i);
    fireEvent.change(envSelect, { target: { value: 'sandbox-arena' } });
    expect(useEngineStore.getState().activeEnvironment).toBe('sandbox-arena');

    // Lighting preset selector hides when not in memory-museum
    expect(screen.queryByLabelText(/lighting preset/i)).not.toBeInTheDocument();
  });
});
