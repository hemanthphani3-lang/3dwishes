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

export interface PlayerControllerProps {
  spawnPosition?: [number, number, number];
  spawnRotation?: [number, number, number];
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
}: PlayerControllerProps) {
  const safeSpawn = sanitizeSpawnPosition(spawnPosition);
  const bodyRef = useRef<RapierRigidBody>(null);
  const avatarMeshRef = useRef<THREE.Group>(null);

  const yawRef = useRef<number>(spawnRotation[1]);
  const pitchRef = useRef<number>(spawnRotation[0]);
  const telemetryTimerRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const fpsAccumulatorRef = useRef<number>(0);
  const currentFpsRef = useRef<number>(60);

  const { camera } = useThree();
  const { rapier, world } = useRapier();

  const cameraMode = useEngineStore((s) => s.cameraMode);
  const respawnNonce = useEngineStore((s) => s.respawnNonce);
  const updateTelemetry = useEngineStore((s) => s.updateTelemetry);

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

    // 2. Consume look deltas (mouse PointerLock or touch drag)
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
    const moveSpeed = engineInput.sprint ? SPRINT_SPEED : WALK_SPEED;
    const { vx, vz } = computeMovementVelocity(
      engineInput.moveX,
      engineInput.moveY,
      yawRef.current,
      moveSpeed
    );

    let vy = currentVel.y;
    const shouldJump = consumeJump();
    if (shouldJump && isGrounded) {
      vy = JUMP_VELOCITY;
    }

    body.setLinvel({ x: vx, y: vy, z: vz }, true);

    // 6. Camera placement (1st-person or 3rd-person with wall collision raycast)
    if (cameraMode === 'first-person') {
      camera.position.set(pos.x, pos.y + EYE_HEIGHT, pos.z);
      camera.rotation.set(pitchRef.current, yawRef.current, 0, 'YXZ');
    } else {
      // Update third-person avatar proxy visual position & yaw
      if (avatarMeshRef.current) {
        avatarMeshRef.current.position.set(pos.x, pos.y, pos.z);
        avatarMeshRef.current.rotation.y = yawRef.current;
      }

      // Cast ray from head pivot toward ideal camera target to avoid clipping behind walls
      const desiredTarget = computeThirdPersonCameraTarget(
        [pos.x, pos.y, pos.z],
        yawRef.current,
        pitchRef.current,
        4.0,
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
        4.0,
        1.45,
        0.65,
        obstructionDist
      );

      scratchCameraTarget.set(safeTarget[0], safeTarget[1], safeTarget[2]);
      camera.position.lerp(scratchCameraTarget, Math.min(1, clampedDelta * 14));
      scratchLookTarget.set(pos.x, pivotY, pos.z);
      camera.lookAt(scratchLookTarget);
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
    }
  });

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

      {/* Third-person local avatar representation (excluded from interaction raycast) */}
      {cameraMode === 'third-person' && (
        <group ref={avatarMeshRef} position={safeSpawn} userData={{ ignoreRaycast: true }}>
          {/* Torso */}
          <mesh position={[0, 0.95, 0]} castShadow userData={{ ignoreRaycast: true }}>
            <capsuleGeometry args={[0.26, 0.55, 8, 16]} />
            <meshStandardMaterial color="#46372A" roughness={0.65} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 1.58, 0]} castShadow userData={{ ignoreRaycast: true }}>
            <sphereGeometry args={[0.2, 16, 16]} />
            <meshStandardMaterial color="#F4D0B4" roughness={0.5} />
          </mesh>
          {/* Facing indicator visor */}
          <mesh position={[0, 1.6, -0.17]} userData={{ ignoreRaycast: true }}>
            <boxGeometry args={[0.2, 0.07, 0.08]} />
            <meshStandardMaterial color="#C8A97E" roughness={0.3} metalness={0.4} />
          </mesh>
        </group>
      )}
    </>
  );
}
