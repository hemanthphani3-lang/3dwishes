import type { Coordinate3D } from '@experience-platform/multiplayer-protocol';

export interface ProximityAudioConfig {
  minDistance?: number; // Distance in meters for 100% volume (default: 2.0m)
  maxDistance?: number; // Cutoff distance where volume reaches 0 (default: 15.0m)
  rolloff?: 'linear' | 'inverse' | 'smoothstep';
}

/**
 * Calculates Euclidean 3D distance between two points in world space
 */
export function calculateDistance(a: Coordinate3D, b: Coordinate3D): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Calculates volume gain factor (0.0 to 1.0) based on distance
 * Rule: Full volume at <= 2m, linear/smooth falloff, cutoff at >= 15m
 */
export function calculateProximityGain(
  distance: number,
  config: ProximityAudioConfig = {}
): number {
  const minDistance = config.minDistance ?? 2.0;
  const maxDistance = config.maxDistance ?? 15.0;

  if (distance <= minDistance) {
    return 1.0;
  }
  if (distance >= maxDistance) {
    return 0.0;
  }

  const normalized = (distance - minDistance) / (maxDistance - minDistance);
  const rolloff = config.rolloff ?? 'linear';

  if (rolloff === 'smoothstep') {
    // Hermite smoothstep interpolation
    const t = Math.max(0, Math.min(1, 1.0 - normalized));
    return t * t * (3 - 2 * t);
  }

  // Linear inverse falloff
  return Math.max(0, Math.min(1, 1.0 - normalized));
}

/**
 * Calculates stereo panning value (-1.0 left to +1.0 right)
 * based on listener position, yaw rotation (radians), and source position
 */
export function calculateProximityPan(
  listenerPos: Coordinate3D,
  listenerYaw: number,
  sourcePos: Coordinate3D
): number {
  const dx = sourcePos[0] - listenerPos[0];
  const dz = sourcePos[2] - listenerPos[2];

  // Rotate world vector into listener's local coordinates
  // In Three.js standard coordinates, negative Z is forward, positive X is right
  const cos = Math.cos(-listenerYaw);
  const sin = Math.sin(-listenerYaw);
  const localX = dx * cos - dz * sin;

  const distHorizontal = Math.sqrt(dx * dx + dz * dz);
  if (distHorizontal < 0.1) return 0;

  // Normalized clamped pan value
  const pan = localX / distHorizontal;
  return Math.max(-1, Math.min(1, pan));
}
