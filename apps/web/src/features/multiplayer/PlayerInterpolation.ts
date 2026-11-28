import * as THREE from 'three';
import type { Coordinate3D } from '@experience-platform/multiplayer-protocol';

export interface TransformSnapshot {
  position: Coordinate3D;
  rotation: Coordinate3D;
  timestamp: number;
}

function sanitizeCoord(coord?: Coordinate3D, fallback: [number, number, number] = [0, 0, 0]): [number, number, number] {
  if (!coord || !Array.isArray(coord)) return fallback;
  return [
    Number.isFinite(coord[0]) ? Number(coord[0]) : fallback[0],
    Number.isFinite(coord[1]) ? Number(coord[1]) : fallback[1],
    Number.isFinite(coord[2]) ? Number(coord[2]) : fallback[2],
  ];
}

/**
 * High-precision client-side interpolation engine for remote player avatars.
 * Smoothly interpolates discrete 20Hz network ticks into fluid 60fps movement.
 */
export class PlayerInterpolator {
  private currentPos = new THREE.Vector3();
  private targetPos = new THREE.Vector3();
  private currentRot = new THREE.Euler(0, 0, 0, 'YXZ');
  private targetRot = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(initialPosition: Coordinate3D = [0, 0, 0], initialRotation: Coordinate3D = [0, 0, 0]) {
    const safePos = sanitizeCoord(initialPosition);
    const safeRot = sanitizeCoord(initialRotation);
    this.currentPos.set(...safePos);
    this.targetPos.set(...safePos);
    this.currentRot.set(...safeRot);
    this.targetRot.set(...safeRot);
  }

  public pushSnapshot(position: Coordinate3D, rotation: Coordinate3D, _timestamp: number = Date.now()) {
    const safePos = sanitizeCoord(position, [this.targetPos.x, this.targetPos.y, this.targetPos.z]);
    const safeRot = sanitizeCoord(rotation, [this.targetRot.x, this.targetRot.y, this.targetRot.z]);
    this.targetPos.set(...safePos);
    this.targetRot.set(...safeRot);
  }

  /**
   * Update interpolation on each animation frame
   * @param delta Frame delta in seconds
   * @param smoothingFactor Lerp rate (default 12 for responsive, fluid movement)
   */
  public update(delta: number, smoothingFactor = 12): {
    position: [number, number, number];
    rotation: [number, number, number];
    velocity: number;
  } {
    const prevX = this.currentPos.x;
    const prevZ = this.currentPos.z;

    // Smooth position interpolation
    const t = Math.min(1.0, delta * smoothingFactor);
    this.currentPos.lerp(this.targetPos, t);

    // Smooth rotation interpolation (shortest angular delta)
    let diff = this.targetRot.y - this.currentRot.y;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.currentRot.y += diff * t;

    // Compute instantaneous planar velocity for walk animations
    const dx = this.currentPos.x - prevX;
    const dz = this.currentPos.z - prevZ;
    const distanceMoved = Math.sqrt(dx * dx + dz * dz);
    const velocity = delta > 0 ? distanceMoved / delta : 0;

    return {
      position: [this.currentPos.x, this.currentPos.y, this.currentPos.z],
      rotation: [this.currentRot.x, this.currentRot.y, this.currentRot.z],
      velocity,
    };
  }

  public getPosition(): [number, number, number] {
    return [this.currentPos.x, this.currentPos.y, this.currentPos.z];
  }

  public getRotation(): [number, number, number] {
    return [this.currentRot.x, this.currentRot.y, this.currentRot.z];
  }
}
