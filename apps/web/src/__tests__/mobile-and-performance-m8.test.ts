import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as THREE from 'three';
import {
  calculateAspectRatioFit,
  getRecommendedMaxTextureSize,
  isMobileOrConstrainedDevice,
} from '../lib/textureOptimizer';
import {
  disposeMaterial,
  disposeThreeObject,
  getWebGLMemoryTelemetry,
} from '../lib/memoryManager';
import { calculateDrsAdjustment } from '../features/viewport/PerformanceMonitor';
import {
  engineInput,
  setMoveAxis,
  addLookDelta,
  consumeLookDelta,
  queueJump,
  consumeJump,
  queueInteract,
  consumeInteract,
  resetEngineInput,
} from '../features/engine/input/inputState';

describe('Milestone 8 (M8) - Mobile Experience & Performance Optimization', () => {
  beforeEach(() => {
    resetEngineInput();
    vi.clearAllMocks();
  });

  describe('1. Dual-Zone Touch Interaction & Input State', () => {
    it('translates virtual joystick touch offset to clamped normalized movement axis', () => {
      // Full forward movement
      setMoveAxis(0, 1.0);
      expect(engineInput.moveX).toBeCloseTo(0);
      expect(engineInput.moveY).toBeCloseTo(1.0);

      // Diagonal movement normalized
      setMoveAxis(1.0, 1.0);
      const expectedNorm = 1 / Math.SQRT2;
      expect(engineInput.moveX).toBeCloseTo(expectedNorm);
      expect(engineInput.moveY).toBeCloseTo(expectedNorm);

      // Reset joystick
      setMoveAxis(0, 0);
      expect(engineInput.moveX).toBe(0);
      expect(engineInput.moveY).toBe(0);
    });

    it('accumulates and consumes touch camera look delta without residual drift', () => {
      addLookDelta(0.015, -0.008);
      addLookDelta(0.005, 0.002);

      const delta = consumeLookDelta();
      expect(delta.yaw).toBeCloseTo(0.02);
      expect(delta.pitch).toBeCloseTo(-0.006);

      // Verify zero-drift after consumption
      const secondDelta = consumeLookDelta();
      expect(secondDelta.yaw).toBe(0);
      expect(secondDelta.pitch).toBe(0);
    });

    it('queues mobile jump action and resets state upon consumption', () => {
      expect(consumeJump()).toBe(false);
      queueJump();
      expect(consumeJump()).toBe(true);
      expect(consumeJump()).toBe(false);
    });

    it('queues contextual mobile interaction and consumes cleanly', () => {
      expect(consumeInteract()).toBe(false);
      queueInteract();
      expect(consumeInteract()).toBe(true);
      expect(consumeInteract()).toBe(false);
    });
  });

  describe('2. Dynamic Resolution Scaling (DRS) & Performance Controller', () => {
    it('maintains DPR when framerate is healthy (>= 55 FPS)', () => {
      const res = calculateDrsAdjustment(2.0, 60, 0);
      expect(res.nextDpr).toBe(2.0);
      expect(res.newLowCount).toBe(0);
    });

    it('increments low count without dropping DPR on occasional frame hitch', () => {
      // 1 second of low FPS
      const step1 = calculateDrsAdjustment(2.0, 24, 0);
      expect(step1.nextDpr).toBe(2.0);
      expect(step1.newLowCount).toBe(1);

      // 2 seconds of low FPS
      const step2 = calculateDrsAdjustment(2.0, 22, 1);
      expect(step2.nextDpr).toBe(2.0);
      expect(step2.newLowCount).toBe(2);
    });

    it('drops DPR by 0.25 after 3 consecutive seconds below 28 FPS', () => {
      // 3 consecutive seconds of low FPS triggers downscaling
      const step3 = calculateDrsAdjustment(2.0, 20, 2, 0.85);
      expect(step3.nextDpr).toBe(1.75);
      expect(step3.newLowCount).toBe(0);

      // Further drops down towards minimum
      const stepNext = calculateDrsAdjustment(1.0, 18, 2, 0.85);
      expect(stepNext.nextDpr).toBe(0.85); // Clamped at minDpr
    });

    it('clamps DPR at minDpr (0.85) to preserve legible text on mobile', () => {
      const clamped = calculateDrsAdjustment(0.85, 15, 2, 0.85);
      expect(clamped.nextDpr).toBe(0.85);
    });
  });

  describe('3. Texture & Asset Optimization for Mobile', () => {
    it('calculates aspect-ratio preserving dimensions fitting within max bounds', () => {
      // Oversized landscape (4000x2000) constrained to max 1024
      const landscape = calculateAspectRatioFit(4000, 2000, 1024);
      expect(landscape.width).toBe(1024);
      expect(landscape.height).toBe(512);

      // Oversized portrait (1500x3000) constrained to max 1024
      const portrait = calculateAspectRatioFit(1500, 3000, 1024);
      expect(portrait.width).toBe(512);
      expect(portrait.height).toBe(1024);

      // Already small image (400x300) should remain unchanged
      const small = calculateAspectRatioFit(400, 300, 1024);
      expect(small.width).toBe(400);
      expect(small.height).toBe(300);
    });

    it('recommends 1024px for mobile devices and 2048px for desktop', () => {
      const maxTex = getRecommendedMaxTextureSize();
      expect([1024, 2048]).toContain(maxTex);
    });

    it('evaluates mobile or constrained device state without throwing', () => {
      const isMobile = isMobileOrConstrainedDevice();
      expect(typeof isMobile).toBe('boolean');
    });
  });

  describe('4. Three.js GPU Memory Disposal & Buffer Cleanup', () => {
    it('recursively disposes materials and all attached texture maps', () => {
      const textureDisposeSpy = vi.fn();
      const mockTexture = { dispose: textureDisposeSpy };

      const materialDisposeSpy = vi.fn();
      const mockMaterial = new THREE.MeshStandardMaterial({
        color: 0xff0000,
      });
      mockMaterial.dispose = materialDisposeSpy;
      (mockMaterial as unknown as { map: typeof mockTexture }).map = mockTexture;

      disposeMaterial(mockMaterial);

      expect(textureDisposeSpy).toHaveBeenCalledTimes(1);
      expect(materialDisposeSpy).toHaveBeenCalledTimes(1);
    });

    it('recursively traverses Object3D hierarchy and disposes geometries & materials', () => {
      const group = new THREE.Group();

      const geom1 = new THREE.BoxGeometry(1, 1, 1);
      const geom1DisposeSpy = vi.spyOn(geom1, 'dispose');
      const mat1 = new THREE.MeshBasicMaterial();
      const mat1DisposeSpy = vi.spyOn(mat1, 'dispose');
      const mesh1 = new THREE.Mesh(geom1, mat1);

      const geom2 = new THREE.SphereGeometry(1);
      const geom2DisposeSpy = vi.spyOn(geom2, 'dispose');
      const mat2 = new THREE.MeshStandardMaterial();
      const mat2DisposeSpy = vi.spyOn(mat2, 'dispose');
      const mesh2 = new THREE.Mesh(geom2, mat2);

      group.add(mesh1);
      mesh1.add(mesh2);

      disposeThreeObject(group);

      expect(geom1DisposeSpy).toHaveBeenCalledTimes(1);
      expect(mat1DisposeSpy).toHaveBeenCalledTimes(1);
      expect(geom2DisposeSpy).toHaveBeenCalledTimes(1);
      expect(mat2DisposeSpy).toHaveBeenCalledTimes(1);
    });

    it('extracts WebGL memory telemetry accurately from renderer info', () => {
      const mockRenderer = {
        info: {
          memory: {
            geometries: 42,
            textures: 18,
          },
          programs: [{}, {}, {}],
          render: {
            calls: 15,
            triangles: 8400,
            points: 0,
            lines: 0,
          },
        },
      } as unknown as THREE.WebGLRenderer;

      const telemetry = getWebGLMemoryTelemetry(mockRenderer);
      expect(telemetry.geometries).toBe(42);
      expect(telemetry.textures).toBe(18);
      expect(telemetry.programs).toBe(3);
      expect(telemetry.drawCalls).toBe(15);
      expect(telemetry.triangles).toBe(8400);
    });
  });
});
