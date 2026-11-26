import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  clampPitch,
  computeMovementVelocity,
  computeThirdPersonCameraTarget,
  MAX_PITCH_RADIANS,
  MIN_PITCH_RADIANS,
  normalizeMovementVector,
  sanitizeSpawnPosition,
} from '../features/engine/physics/math';
import {
  addLookDelta,
  consumeInteract,
  consumeJump,
  consumeLookDelta,
  engineInput,
  queueInteract,
  queueJump,
  resetEngineInput,
  setMoveAxis,
} from '../features/engine/input/inputState';
import { GRAPHICS_PRESETS, useEngineStore } from '../stores/useEngineStore';
import { EngineHUD } from '../features/engine/EngineHUD';
import { TouchControlsOverlay } from '../features/engine/input/TouchControlsOverlay';
import { SceneLoadingOverlay } from '../features/engine/SceneLoadingOverlay';
import { AppRoutes } from '../router';
import { useAuthStore } from '../stores/useAuthStore';

describe('M2 Physics & Camera Math', () => {
  it('clamps vertical pitch within safe viewing bounds', () => {
    expect(clampPitch(10)).toBe(MAX_PITCH_RADIANS);
    expect(clampPitch(-10)).toBe(MIN_PITCH_RADIANS);
    expect(clampPitch(0.5)).toBe(0.5);
  });

  it('normalizes diagonal movement vectors to prevent faster diagonal speed', () => {
    const diag = normalizeMovementVector(1, 1);
    expect(Math.hypot(diag.x, diag.y)).toBeCloseTo(1, 5);
    expect(normalizeMovementVector(0.5, 0)).toEqual({ x: 0.5, y: 0 });
  });

  it('computes world-space XZ velocity from yaw and input axes', () => {
    // Facing -Z (yaw = 0), pressing forward (moveY = 1) moves along -Z
    const forward = computeMovementVelocity(0, 1, 0, 5);
    expect(forward.vx).toBeCloseTo(0, 5);
    expect(forward.vz).toBeCloseTo(-5, 5);

    // Facing -Z (yaw = 0), pressing right (moveX = 1) moves along +X
    const right = computeMovementVelocity(1, 0, 0, 5);
    expect(right.vx).toBeCloseTo(5, 5);
    expect(right.vz).toBeCloseTo(0, 5);
  });

  it('computes third-person camera target and respects wall obstruction distance', () => {
    const unobstructed = computeThirdPersonCameraTarget([0, 0, 0], 0, 0, 4.0, 1.45);
    expect(unobstructed[2]).toBeCloseTo(4.0, 4);

    const occluded = computeThirdPersonCameraTarget([0, 0, 0], 0, 0, 4.0, 1.45, 0.65, 1.5);
    expect(occluded[2]).toBeCloseTo(1.25, 4);
  });

  it('sanitizes spawn position to avoid clipping into y=0 floor', () => {
    expect(sanitizeSpawnPosition([0, 0, 7])).toEqual([0, 0.1, 7]);
    expect(sanitizeSpawnPosition([2, 1.5, -3])).toEqual([2, 1.5, -3]);
  });
});

describe('M2 Input State Buffer', () => {
  beforeEach(() => {
    resetEngineInput();
  });

  it('clamps diagonal axes and accumulates/consumes look deltas', () => {
    setMoveAxis(1, 1);
    expect(Math.hypot(engineInput.moveX, engineInput.moveY)).toBeCloseTo(1, 5);

    addLookDelta(0.1, -0.05);
    addLookDelta(0.2, 0.02);
    const delta = consumeLookDelta();
    expect(delta.yaw).toBeCloseTo(0.3, 5);
    expect(delta.pitch).toBeCloseTo(-0.03, 5);
    expect(consumeLookDelta()).toEqual({ yaw: 0, pitch: 0 });
  });

  it('queues and consumes jump and interact inputs', () => {
    expect(consumeJump()).toBe(false);
    queueJump();
    expect(consumeJump()).toBe(true);
    expect(consumeJump()).toBe(false);

    expect(consumeInteract()).toBe(false);
    queueInteract();
    expect(consumeInteract()).toBe(true);
    expect(consumeInteract()).toBe(false);
  });
});

describe('M2 Engine Store, Graphics Presets & HUD', () => {
  beforeEach(() => {
    useEngineStore.getState().resetEngineState();
    useEngineStore.setState({ isTouchDevice: false, graphicsQuality: 'high' });
    useAuthStore.setState({
      session: null,
      user: null,
      profile: null,
      isInitialized: true,
      isLoading: false,
      error: null,
    });
  });

  it('caps DPR across all graphics presets at <= 2', () => {
    for (const preset of Object.values(GRAPHICS_PRESETS)) {
      expect(preset.dpr[1]).toBeLessThanOrEqual(2);
    }
  });

  it('protects /engine-sandbox route from unauthenticated visitors', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/engine-sandbox']}>
          <AppRoutes />
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('toggles camera mode, graphics preset, and displays telemetry in EngineHUD', () => {
    useEngineStore.getState().updateTelemetry({
      position: [1.5, 0.0, 4.2],
      isGrounded: true,
      speed: 4.5,
      fps: 60,
    });

    render(
      <MemoryRouter>
        <EngineHUD />
      </MemoryRouter>
    );

    expect(screen.getByTestId('engine-telemetry')).toHaveTextContent('60 FPS');
    expect(screen.getByTestId('engine-telemetry')).toHaveTextContent('Grounded');

    fireEvent.click(screen.getByRole('button', { name: /1st person/i }));
    expect(useEngineStore.getState().cameraMode).toBe('third-person');

    fireEvent.change(screen.getByLabelText(/graphics quality preset/i), {
      target: { value: 'low' },
    });
    expect(useEngineStore.getState().graphicsQuality).toBe('low');
  });

  it('renders mobile TouchControlsOverlay when touch mode is active', () => {
    useEngineStore.setState({
      isTouchDevice: true,
      focusedInteractable: {
        id: 'exhibit-alpha',
        label: 'Exhibit Alpha',
        description: 'Test',
        distance: 2.1,
      },
    });

    render(<TouchControlsOverlay />);
    expect(screen.getByTestId('touch-joystick')).toBeInTheDocument();
    expect(screen.getByTestId('touch-look-surface')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /jump/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /inspect exhibit alpha/i })).toBeInTheDocument();
  });

  it('renders SceneLoadingOverlay only until engineReady is true', () => {
    const { rerender } = render(<SceneLoadingOverlay />);
    expect(screen.getByRole('status')).toHaveTextContent(/preparing 3d environment/i);

    useEngineStore.getState().setEngineReady(true);
    rerender(<SceneLoadingOverlay />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
