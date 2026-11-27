import { describe, it, expect } from 'vitest';
import { PlayerInterpolator } from '../features/multiplayer/PlayerInterpolation';

describe('PlayerInterpolator Client Smoothing Engine', () => {
  it('initializes at starting position and rotation', () => {
    const interpolator = new PlayerInterpolator([1, 2, 3], [0, 1.57, 0]);
    expect(interpolator.getPosition()).toEqual([1, 2, 3]);
    expect(interpolator.getRotation()).toEqual([0, 1.57, 0]);
  });

  it('smoothly interpolates towards pushed target snapshot over frame delta', () => {
    const interpolator = new PlayerInterpolator([0, 0, 0], [0, 0, 0]);
    interpolator.pushSnapshot([10, 0, 10], [0, 3.14, 0]);

    // Advance 1 frame (16.6ms) with smoothing factor 12
    const frameResult = interpolator.update(0.0166, 12);

    // Should have moved partially towards 10, not instantaneous jump
    expect(frameResult.position[0]).toBeGreaterThan(0);
    expect(frameResult.position[0]).toBeLessThan(10);
    expect(frameResult.position[2]).toBeGreaterThan(0);
    expect(frameResult.position[2]).toBeLessThan(10);
    expect(frameResult.velocity).toBeGreaterThan(0);
  });

  it('reaches target position asymptotically over multiple frames', () => {
    const interpolator = new PlayerInterpolator([0, 0, 0], [0, 0, 0]);
    interpolator.pushSnapshot([5, 0, 5], [0, 1.0, 0]);

    // Simulate 60 frames (1 second)
    let lastResult = interpolator.update(0.0166, 12);
    for (let i = 0; i < 60; i++) {
      lastResult = interpolator.update(0.0166, 12);
    }

    expect(Math.round(lastResult.position[0])).toBe(5);
    expect(Math.round(lastResult.position[2])).toBe(5);
  });
});
