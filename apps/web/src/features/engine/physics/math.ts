/**
 * Pure 3D movement, camera, and spawn math utilities.
 * Isolated from Three/Rapier runtime for deterministic unit testing.
 */

export const MAX_PITCH_RADIANS = Math.PI / 2.25; // ~80 degrees up/down clamp
export const MIN_PITCH_RADIANS = -Math.PI / 2.25;

export function clampPitch(pitch: number): number {
  return Math.max(MIN_PITCH_RADIANS, Math.min(MAX_PITCH_RADIANS, pitch));
}

export function normalizeMovementVector(
  moveX: number,
  moveY: number
): { x: number; y: number } {
  const magnitude = Math.hypot(moveX, moveY);
  if (magnitude <= 1) {
    return { x: moveX, y: moveY };
  }
  return {
    x: moveX / magnitude,
    y: moveY / magnitude,
  };
}

/**
 * Projects 2D input (moveX = strafe right/left, moveY = forward/backward)
 * onto the XZ ground plane relative to camera yaw.
 * Note: moveY > 0 is forward (-Z when yaw === 0).
 */
export function computeMovementVelocity(
  moveX: number,
  moveY: number,
  yaw: number,
  speed: number
): { vx: number; vz: number } {
  const normalized = normalizeMovementVector(moveX, moveY);
  const sinYaw = Math.sin(yaw);
  const cosYaw = Math.cos(yaw);

  // Forward direction at yaw=0 is (0, -1), right direction is (1, 0)
  const forwardX = -sinYaw;
  const forwardZ = -cosYaw;
  const rightX = cosYaw;
  const rightZ = -sinYaw;

  return {
    vx: (forwardX * normalized.y + rightX * normalized.x) * speed,
    vz: (forwardZ * normalized.y + rightZ * normalized.x) * speed,
  };
}

/**
 * Computes desired third-person camera position behind and above the player,
 * respecting optional raycast wall occlusion distance.
 */
export function computeThirdPersonCameraTarget(
  playerPos: [number, number, number],
  yaw: number,
  pitch: number,
  desiredDistance = 4.0,
  pivotHeight = 1.45,
  minDistance = 0.6,
  obstructionDistance?: number | null
): [number, number, number] {
  const effectiveDistance =
    obstructionDistance !== undefined && obstructionDistance !== null
      ? Math.max(minDistance, Math.min(desiredDistance, obstructionDistance - 0.25))
      : desiredDistance;

  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);

  // Camera sits opposite to forward vector
  const offsetX = Math.sin(yaw) * cosPitch * effectiveDistance;
  const offsetY = -sinPitch * effectiveDistance * 0.65;
  const offsetZ = Math.cos(yaw) * cosPitch * effectiveDistance;

  return [
    playerPos[0] + offsetX,
    Math.max(playerPos[1] + 0.35, playerPos[1] + pivotHeight + offsetY),
    playerPos[2] + offsetZ,
  ];
}

/**
 * Ensures player spawn point starts safely above ground surface so capsule never clips floor.
 */
export function sanitizeSpawnPosition(
  spawn: [number, number, number]
): [number, number, number] {
  return [spawn[0], Math.max(spawn[1], 0.1), spawn[2]];
}
