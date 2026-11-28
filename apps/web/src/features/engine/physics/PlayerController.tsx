import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CapsuleCollider, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier';
import { useEngineStore } from '../../../stores/useEngineStore';
import { consumeJump, consumeLookDelta, engineInput } from '../input/inputState';
import {
  clampPitch,
  computeMovementVelocity,
  computeThirdPersonCameraTarget,
  sanitizeSpawnPosition,
} from './math';

import { useStudioStore } from '../../studio/useStudioStore';
import type { AvatarConfig } from '@experience-platform/shared-types';
import { AvatarMesh } from '../../avatars/AvatarMesh';

export interface PlayerControllerProps {
  spawnPosition?: [number, number, number];
  spawnRotation?: [number, number, number];
  driveCamera?: boolean;
  avatarConfig?: AvatarConfig;
  isCurator?: boolean;
  onMovementChange?: (
    position: [number, number, number],
    rotation: [number, number, number],
    animationState: 'idle' | 'walking' | 'running',
    teleport?: boolean
  ) => void;
}

const WALK_SPEED = 4.5;
const SPRINT_SPEED = 7.2;
const JUMP_VELOCITY = 6.6;
const EYE_HEIGHT = 1.55;
const MAX_INTERACT_RESPAWN_Y = -15;

// Pre-allocated scratch vectors to maintain zero allocations inside useFrame
const scratchCameraTarget = new THREE.Vector3();
const scratchLookTarget = new THREE.Vector3();

function getRayHitDistance(hit: unknown): number | null {
  if (!hit || typeof hit !== 'object') return null;
  const candidate = hit as { timeOfImpact?: number; toi?: number };
  if (typeof candidate.timeOfImpact === 'number') return candidate.timeOfImpact;
  if (typeof candidate.toi === 'number') return candidate.toi;
  return null;
}

export function PlayerController({
  spawnPosition = [0, 0.2, 7],
  spawnRotation = [0, 0, 0],
  driveCamera = true,
  avatarConfig,
  isCurator = false,
  onMovementChange,
}: PlayerControllerProps) {
  const safeSpawn = sanitizeSpawnPosition(spawnPosition);
  const bodyRef = useRef<RapierRigidBody>(null);
  const avatarMeshRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const walkCycleRef = useRef<number>(0);

  const [animationState, setAnimationState] = useState<'idle' | 'walking' | 'running'>('idle');
  const animStateRef = useRef<'idle' | 'walking' | 'running'>('idle');
  const [isGroundedState, setIsGroundedState] = useState<boolean>(true);
  const isGroundedRef = useRef<boolean>(true);

  const lastGroundedTimeRef = useRef<number>(0);
  const jumpBufferTimeRef = useRef<number>(0);
  const lastMovingYawRef = useRef<number>(spawnRotation[1] + Math.PI);

  const yawRef = useRef<number>(spawnRotation[1]);
  const pitchRef = useRef<number>(spawnRotation[0]);
  const telemetryTimerRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const fpsAccumulatorRef = useRef<number>(0);
  const currentFpsRef = useRef<number>(60);
  const teleportQueuedRef = useRef<boolean>(true); // Initial spawn is a teleport

  const { camera } = useThree();
  const { rapier, world } = useRapier();

  const cameraMode = useEngineStore((s) => s.cameraMode);
  const cameraDistance = useEngineStore((s) => s.cameraDistance ?? 3.8);
  const respawnNonce = useEngineStore((s) => s.respawnNonce);
  const updateTelemetry = useEngineStore((s) => s.updateTelemetry);
  const isDraggingGizmo = useStudioStore((s) => s.isDraggingGizmo);

  // Set initial Euler rotation order once for FPS look stability
  useEffect(() => {
    camera.rotation.order = 'YXZ';
  }, [camera]);

  // Handle explicit respawn triggers
  useEffect(() => {
    if (respawnNonce === 0) return;
    const body = bodyRef.current;
    if (!body) return;
    body.setTranslation({ x: safeSpawn[0], y: safeSpawn[1], z: safeSpawn[2] }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    yawRef.current = spawnRotation[1];
    pitchRef.current = spawnRotation[0];
    lastMovingYawRef.current = spawnRotation[1] + Math.PI;
    teleportQueuedRef.current = true;
    if (avatarMeshRef.current) {
      avatarMeshRef.current.rotation.y = spawnRotation[1] + Math.PI;
    }
  }, [respawnNonce, safeSpawn, spawnRotation]);

  useFrame((_, delta) => {
    const body = bodyRef.current;
    if (!body) return;

    const clampedDelta = Math.min(delta, 0.05);

    // 1. Update rolling FPS estimate
    frameCountRef.current += 1;
    fpsAccumulatorRef.current += delta;
    if (fpsAccumulatorRef.current >= 0.5) {
      currentFpsRef.current = Math.round(frameCountRef.current / fpsAccumulatorRef.current);
      frameCountRef.current = 0;
      fpsAccumulatorRef.current = 0;
    }

    // 2. Consume look deltas (mouse PointerLock or touch drag or RMB drag)
    const { yaw: yawDelta, pitch: pitchDelta } = consumeLookDelta();
    if (yawDelta !== 0 || pitchDelta !== 0) {
      yawRef.current += yawDelta;
      pitchRef.current = clampPitch(pitchRef.current + pitchDelta);
    }

    const pos = body.translation();

    // 3. Fall-recovery safeguard
    if (pos.y < MAX_INTERACT_RESPAWN_Y) {
      body.setTranslation({ x: safeSpawn[0], y: safeSpawn[1], z: safeSpawn[2] }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      teleportQueuedRef.current = true;
      return;
    }

    // 4. Ground detection raycast excluding own player rigid body
    const groundRay = new rapier.Ray(
      { x: pos.x, y: pos.y + 0.5, z: pos.z },
      { x: 0, y: -1, z: 0 }
    );
    const groundHit = world.castRay(
      groundRay,
      1.0,
      true,
      undefined,
      undefined,
      undefined,
      body,
      (collider: any) => {
        try {
          return collider.parent()?.handle !== body.handle;
        } catch {
          return true;
        }
      }
    );
    const groundDistance = getRayHitDistance(groundHit);
    const isRayGrounded = groundDistance !== null && groundDistance <= 0.75;
    const currentVel = body.linvel();
    const isFloorContact = Math.abs(currentVel.y) < 0.6 && pos.y <= 0.35;
    const isGrounded = isRayGrounded || isFloorContact;

    const now = performance.now();
    if (isGrounded) {
      lastGroundedTimeRef.current = now;
    }

    if (isGrounded !== isGroundedRef.current) {
      isGroundedRef.current = isGrounded;
      setIsGroundedState(isGrounded);
    }

    // 5. Horizontal velocity + jump buffer & coyote time
    let vx = 0;
    let vz = 0;

    // Pause player movement if dragging a 3D gizmo
    if (!isDraggingGizmo) {
      const moveSpeed = engineInput.sprint ? SPRINT_SPEED : WALK_SPEED;
      const vel = computeMovementVelocity(
        engineInput.moveX,
        engineInput.moveY,
        yawRef.current,
        moveSpeed
      );
      vx = vel.vx;
      vz = vel.vz;
    }

    // Jump handling: 250ms input buffer + 250ms coyote time ensures jump never drops while walking
    if (consumeJump()) {
      jumpBufferTimeRef.current = now + 250;
    }

    const coyoteGrounded = (now - lastGroundedTimeRef.current) < 250;
    const hasBufferedJump = now < jumpBufferTimeRef.current;

    let vy = currentVel.y;
    if (hasBufferedJump && coyoteGrounded && !isDraggingGizmo) {
      vy = JUMP_VELOCITY;
      jumpBufferTimeRef.current = 0; // Consume jump buffer
      lastGroundedTimeRef.current = 0; // In air, consume coyote window
    }

    body.setLinvel({ x: vx, y: vy, z: vz }, true);

    const isMoving = Math.hypot(vx, vz) > 0.1;
    const currentAnim = isMoving ? (engineInput.sprint ? 'running' : 'walking') : 'idle';
    if (currentAnim !== animStateRef.current) {
      animStateRef.current = currentAnim;
      setAnimationState(currentAnim);
    }

    // Update avatar visual position & Free Fire style facing rotation
    if (avatarMeshRef.current) {
      avatarMeshRef.current.position.set(pos.x, pos.y, pos.z);

      // Free Fire / 3rd-person BR character orientation:
      // When moving, the character rotates smoothly toward the direction of travel: Math.atan2(vx, vz)
      // When idle, character smoothly maintains facing direction without jarring 180-degree snaps!
      let targetYaw: number;
      if (isMoving) {
        targetYaw = Math.atan2(vx, vz);
        lastMovingYawRef.current = targetYaw;
      } else {
        targetYaw = lastMovingYawRef.current;
      }

      let diff = targetYaw - avatarMeshRef.current.rotation.y;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      avatarMeshRef.current.rotation.y += diff * Math.min(1, clampedDelta * 14);

      // Animate procedural limbs smoothly when moving
      walkCycleRef.current += isMoving ? clampedDelta * (engineInput.sprint ? 14 : 9) : 0;
      const walkAngle = Math.sin(walkCycleRef.current);

      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = isMoving ? walkAngle * 0.45 : 0;
        rightLegRef.current.rotation.x = isMoving ? -walkAngle * 0.45 : 0;
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = isMoving ? -walkAngle * 0.35 : 0;
        rightArmRef.current.rotation.x = isMoving ? walkAngle * 0.35 : 0;
      }
    }

    // 6. Camera placement (1st-person or 3rd-person with wall collision raycast)
    if (driveCamera) {
      if (cameraMode === 'first-person') {
        camera.position.set(pos.x, pos.y + EYE_HEIGHT, pos.z);
        camera.rotation.set(pitchRef.current, yawRef.current, 0, 'YXZ');
      } else {
        // Cast ray from head pivot toward ideal camera target to avoid clipping behind walls
        const desiredTarget = computeThirdPersonCameraTarget(
          [pos.x, pos.y, pos.z],
          yawRef.current,
          pitchRef.current,
          cameraDistance,
          1.45
        );
        const pivotY = pos.y + 1.45;
        const dirX = desiredTarget[0] - pos.x;
        const dirY = desiredTarget[1] - pivotY;
        const dirZ = desiredTarget[2] - pos.z;
        const dist = Math.hypot(dirX, dirY, dirZ);

        let obstructionDist: number | null = null;
        if (dist > 0.01) {
          const camRay = new rapier.Ray(
            { x: pos.x, y: pivotY, z: pos.z },
            { x: dirX / dist, y: dirY / dist, z: dirZ / dist }
          );
          const camHit = world.castRay(
            camRay,
            dist,
            true,
            undefined,
            undefined,
            undefined,
            body
          );
          obstructionDist = getRayHitDistance(camHit);
        }

        const safeTarget = computeThirdPersonCameraTarget(
          [pos.x, pos.y, pos.z],
          yawRef.current,
          pitchRef.current,
          cameraDistance,
          1.45,
          0.65,
          obstructionDist
        );

        scratchCameraTarget.set(safeTarget[0], safeTarget[1], safeTarget[2]);
        camera.position.lerp(scratchCameraTarget, Math.min(1, clampedDelta * 14));
        scratchLookTarget.set(pos.x, pivotY, pos.z);
        camera.lookAt(scratchLookTarget);
      }
    }

    // 7. Throttled telemetry & 20Hz authoritative multiplayer stream
    telemetryTimerRef.current += delta;
    if (telemetryTimerRef.current >= 0.05) {
      telemetryTimerRef.current = 0;
      const speed = Math.round(Math.hypot(vx, vz) * 10) / 10;
      updateTelemetry({
        position: [
          Math.round(pos.x * 100) / 100,
          Math.round(pos.y * 100) / 100,
          Math.round(pos.z * 100) / 100,
        ],
        isGrounded,
        speed,
        fps: currentFpsRef.current,
      });

      // 8. Stream movement to authoritative multiplayer room server (20Hz)
      if (onMovementChange) {
        const currentYaw = avatarMeshRef.current ? avatarMeshRef.current.rotation.y : lastMovingYawRef.current;
        const isTeleport = teleportQueuedRef.current;
        teleportQueuedRef.current = false;
        onMovementChange(
          [pos.x, pos.y, pos.z],
          [pitchRef.current, currentYaw, 0],
          currentAnim,
          isTeleport
        );
      }
    }
  });

  // Render avatar mesh whenever in third-person mode or when free orbit camera is active
  const shouldRenderAvatar = cameraMode === 'third-person' || !driveCamera;

  return (
    <>
      <RigidBody
        ref={bodyRef}
        type="dynamic"
        colliders={false}
        position={safeSpawn}
        enabledRotations={[false, false, false]}
        lockRotations
        linearDamping={0.2}
        friction={0}
        userData={{ ignoreRaycast: true }}
      >
        {/* Total height: 2*(0.55 + 0.35) = 1.8m, bottom touches y=0 relative to body */}
        <CapsuleCollider args={[0.55, 0.35]} position={[0, 0.9, 0]} />
      </RigidBody>

      {/* 3D Avatar (Procedural or VRM) */}
      {shouldRenderAvatar && (
        <group
          ref={avatarMeshRef}
          position={safeSpawn}
          rotation={[0, spawnRotation[1] + Math.PI, 0]}
          userData={{ ignoreRaycast: true }}
        >
          <AvatarMesh
            avatarConfig={avatarConfig}
            isCurator={isCurator}
            isMoving={animationState !== 'idle'}
            animationState={animationState}
            isGrounded={isGroundedState}
            isLocalPlayer={true}
            leftLegRef={leftLegRef}
            rightLegRef={rightLegRef}
            leftArmRef={leftArmRef}
            rightArmRef={rightArmRef}
          />
        </group>
      )}
    </>
  );
}
