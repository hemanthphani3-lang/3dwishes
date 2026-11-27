import { useEffect, useRef } from 'react';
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

export interface PlayerControllerProps {
  spawnPosition?: [number, number, number];
  spawnRotation?: [number, number, number];
  driveCamera?: boolean;
  onMovementChange?: (
    position: [number, number, number],
    rotation: [number, number, number],
    animationState: 'idle' | 'walking' | 'running'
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

  const yawRef = useRef<number>(spawnRotation[1]);
  const pitchRef = useRef<number>(spawnRotation[0]);
  const telemetryTimerRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const fpsAccumulatorRef = useRef<number>(0);
  const currentFpsRef = useRef<number>(60);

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
      return;
    }

    // 4. Ground detection raycast excluding own player rigid body
    const groundRay = new rapier.Ray(
      { x: pos.x, y: pos.y + 0.35, z: pos.z },
      { x: 0, y: -1, z: 0 }
    );
    const groundHit = world.castRay(
      groundRay,
      0.48,
      true,
      undefined,
      undefined,
      undefined,
      body
    );
    const groundDistance = getRayHitDistance(groundHit);
    const isGrounded = groundDistance !== null && groundDistance <= 0.44;

    // 5. Horizontal velocity + jump
    const currentVel = body.linvel();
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

    let vy = currentVel.y;
    const shouldJump = consumeJump();
    if (shouldJump && isGrounded && !isDraggingGizmo) {
      vy = JUMP_VELOCITY;
    }

    body.setLinvel({ x: vx, y: vy, z: vz }, true);

    // Update avatar proxy visual position & yaw
    if (avatarMeshRef.current) {
      avatarMeshRef.current.position.set(pos.x, pos.y, pos.z);
      avatarMeshRef.current.rotation.y = yawRef.current;

      // Animate limbs smoothly when moving
      const isMoving = Math.hypot(vx, vz) > 0.1;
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

    // 7. Throttled telemetry update (~10Hz)
    telemetryTimerRef.current += delta;
    if (telemetryTimerRef.current >= 0.1) {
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

      // 8. Stream movement to authoritative multiplayer room server
      if (onMovementChange) {
        const isMoving = Math.hypot(vx, vz) > 0.1;
        const animationState = isMoving ? (engineInput.sprint ? 'running' : 'walking') : 'idle';
        onMovementChange(
          [pos.x, pos.y, pos.z],
          [pitchRef.current, yawRef.current, 0],
          animationState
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

      {/* Stylized Archival Curator Avatar */}
      {shouldRenderAvatar && (
        <group ref={avatarMeshRef} position={safeSpawn} userData={{ ignoreRaycast: true }}>
          {/* Main Torso: Elegant Curator Blazer */}
          <mesh position={[0, 0.98, 0]} castShadow userData={{ ignoreRaycast: true }}>
            <capsuleGeometry args={[0.26, 0.52, 8, 16]} />
            <meshStandardMaterial color="#2B2118" roughness={0.7} />
          </mesh>

          {/* Inner Shirt / Collar */}
          <mesh position={[0, 1.15, -0.16]} userData={{ ignoreRaycast: true }}>
            <boxGeometry args={[0.16, 0.22, 0.08]} />
            <meshStandardMaterial color="#FDFBF7" roughness={0.4} />
          </mesh>

          {/* Golden Curator Badge */}
          <mesh position={[-0.12, 1.12, -0.22]} userData={{ ignoreRaycast: true }}>
            <boxGeometry args={[0.07, 0.09, 0.02]} />
            <meshStandardMaterial color="#D4AF37" metalness={0.8} roughness={0.2} />
          </mesh>

          {/* Head */}
          <mesh position={[0, 1.58, 0]} castShadow userData={{ ignoreRaycast: true }}>
            <sphereGeometry args={[0.19, 16, 16]} />
            <meshStandardMaterial color="#E8BEAC" roughness={0.5} />
          </mesh>

          {/* Curator Hair / Cap */}
          <mesh position={[0, 1.66, 0.02]} castShadow userData={{ ignoreRaycast: true }}>
            <sphereGeometry args={[0.2, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color="#1A1412" roughness={0.9} />
          </mesh>

          {/* Glasses / Visor */}
          <mesh position={[0, 1.6, -0.17]} userData={{ ignoreRaycast: true }}>
            <boxGeometry args={[0.22, 0.06, 0.06]} />
            <meshStandardMaterial color="#948075" roughness={0.2} metalness={0.7} />
          </mesh>

          {/* Left Arm */}
          <mesh ref={leftArmRef} position={[-0.32, 0.98, 0]} castShadow userData={{ ignoreRaycast: true }}>
            <capsuleGeometry args={[0.07, 0.42, 6, 12]} />
            <meshStandardMaterial color="#2B2118" roughness={0.7} />
          </mesh>

          {/* Right Arm */}
          <mesh ref={rightArmRef} position={[0.32, 0.98, 0]} castShadow userData={{ ignoreRaycast: true }}>
            <capsuleGeometry args={[0.07, 0.42, 6, 12]} />
            <meshStandardMaterial color="#2B2118" roughness={0.7} />
          </mesh>

          {/* Left Leg */}
          <mesh ref={leftLegRef} position={[-0.14, 0.42, 0]} castShadow userData={{ ignoreRaycast: true }}>
            <capsuleGeometry args={[0.09, 0.45, 6, 12]} />
            <meshStandardMaterial color="#1E1915" roughness={0.8} />
          </mesh>

          {/* Right Leg */}
          <mesh ref={rightLegRef} position={[0.14, 0.42, 0]} castShadow userData={{ ignoreRaycast: true }}>
            <capsuleGeometry args={[0.09, 0.45, 6, 12]} />
            <meshStandardMaterial color="#1E1915" roughness={0.8} />
          </mesh>

          {/* Left Shoe */}
          <mesh position={[-0.14, 0.06, -0.05]} castShadow userData={{ ignoreRaycast: true }}>
            <boxGeometry args={[0.13, 0.1, 0.22]} />
            <meshStandardMaterial color="#110E0C" roughness={0.4} />
          </mesh>

          {/* Right Shoe */}
          <mesh position={[0.14, 0.06, -0.05]} castShadow userData={{ ignoreRaycast: true }}>
            <boxGeometry args={[0.13, 0.1, 0.22]} />
            <meshStandardMaterial color="#110E0C" roughness={0.4} />
          </mesh>
        </group>
      )}
    </>
  );
}
