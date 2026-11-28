import { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { engineInput } from '../engine/input/inputState';

export interface VRMAvatarRendererProps {
  url: string;
  isCurator?: boolean;
  isSpeaking?: boolean;
  animationState?: 'idle' | 'walking' | 'running' | 'inspecting';
  isMoving?: boolean;
  isGrounded?: boolean;
  isLocalPlayer?: boolean;
  gender?: 'male' | 'female';
}

// Global in-memory cache for parsed GLTF base scenes
const vrmSceneCache = new Map<string, Promise<THREE.Group>>();

/**
 * Preload a VRM avatar model in the background so it switches instantly
 */
export function preloadVRM(url: string): Promise<THREE.Group> {
  return fetchAndParseVRM(url);
}

/**
 * Fetch and parse a VRM model with HTTP streaming and in-memory caching
 */
export async function fetchAndParseVRM(
  url: string,
  onProgress?: (progress: number) => void
): Promise<THREE.Group> {
  const existing = vrmSceneCache.get(url);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to download VRM model: HTTP ${response.status}`);
      }

      const contentLength = response.headers.get('content-length');
      const totalBytes = contentLength ? parseInt(contentLength, 10) : 17000000;

      let buffer: ArrayBuffer;
      if (response.body && typeof ReadableStream !== 'undefined') {
        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let receivedBytes = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            receivedBytes += value.length;
            if (onProgress && totalBytes > 0) {
              onProgress(Math.min(99, Math.round((receivedBytes / totalBytes) * 100)));
            }
          }
        }

        const merged = new Uint8Array(receivedBytes);
        let offset = 0;
        for (const chunk of chunks) {
          merged.set(chunk, offset);
          offset += chunk.length;
        }
        buffer = merged.buffer;
      } else {
        buffer = await response.arrayBuffer();
      }

      if (onProgress) onProgress(100);

      const loader = new GLTFLoader();
      const gltf = await loader.parseAsync(buffer, url);
      return gltf.scene;
    } catch (err) {
      vrmSceneCache.delete(url);
      console.error(`Failed to load VRM model from ${url}:`, err);
      throw err;
    }
  })();

  vrmSceneCache.set(url, promise);
  return promise;
}

interface BoneRig {
  hips?: THREE.Object3D;
  spine?: THREE.Object3D;
  chest?: THREE.Object3D;
  head?: THREE.Object3D;
  leftUpperArm?: THREE.Object3D;
  rightUpperArm?: THREE.Object3D;
  leftLowerArm?: THREE.Object3D;
  rightLowerArm?: THREE.Object3D;
  leftHand?: THREE.Object3D;
  rightHand?: THREE.Object3D;
  leftUpperLeg?: THREE.Object3D;
  rightUpperLeg?: THREE.Object3D;
  leftLowerLeg?: THREE.Object3D;
  rightLowerLeg?: THREE.Object3D;
  leftFoot?: THREE.Object3D;
  rightFoot?: THREE.Object3D;
}

/**
 * VRMAvatarRenderer
 * High-performance 3D humanoid avatar renderer using VRM 1.0 models.
 * Supports male and female VRoid avatars, skeletal cloning, walk cycles,
 * idle breathing, and speaking indicators.
 */
export function VRMAvatarRenderer({
  url,
  isCurator = false,
  isSpeaking = false,
  animationState = 'idle',
  isMoving = false,
  isGrounded = true,
  isLocalPlayer = false,
  gender,
}: VRMAvatarRendererProps) {
  const groupRef = useRef<THREE.Group>(null);
  const speakingHaloRef = useRef<THREE.Group>(null);
  const loadingRingsRef = useRef<THREE.Group>(null);
  const [modelGroup, setModelGroup] = useState<THREE.Group | null>(null);
  const [bones, setBones] = useState<BoneRig | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

  // Gait cycle timing and rest height
  const walkCycleRef = useRef<number>(0);
  const baseHipsYRef = useRef<number | null>(null);

  // Compute model scale
  const isFemale = gender === 'female' || url.toLowerCase().includes('female');
  const baseScale = isFemale ? 1.22 : 0.98;

  // Memoized speaking glow material
  const speakingMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#34D399',
        transparent: true,
        opacity: 0.75,
      }),
    []
  );

  // Memoized loading silhouette material
  const loadingMaterials = useMemo(
    () => ({
      silhouette: new THREE.MeshStandardMaterial({
        color: '#E8BEAC',
        roughness: 0.6,
        transparent: true,
        opacity: 0.85,
      }),
      torso: new THREE.MeshStandardMaterial({
        color: isFemale ? '#7C3AED' : '#1E293B',
        roughness: 0.7,
        transparent: true,
        opacity: 0.9,
      }),
      pants: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.8,
        transparent: true,
        opacity: 0.9,
      }),
      ring: new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
      errorRing: new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
    }),
    [isFemale]
  );

  useEffect(() => {
    let active = true;
    setLoadError(null);
    setDownloadProgress(0);

    fetchAndParseVRM(url, (pct) => {
      if (active) setDownloadProgress(pct);
    })
      .then((baseScene) => {
        if (!active) return;
        // Clone the scene for independent bone transformations
        const cloned = SkeletonUtils.clone(baseScene) as THREE.Group;
        cloned.visible = true;

        // Configure shadows, visibility & raycast ignore
        cloned.traverse((node) => {
          node.visible = true;
          node.userData.ignoreRaycast = true;
          if ((node as THREE.Mesh).isMesh) {
            const mesh = node as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.frustumCulled = false;
          }
        });

        // Resolve standard VRM / humanoid bones
        const rig: BoneRig = {
          hips: cloned.getObjectByName('J_Bip_C_Hips') || undefined,
          spine: cloned.getObjectByName('J_Bip_C_Spine') || undefined,
          chest: cloned.getObjectByName('J_Bip_C_Chest') || undefined,
          head: cloned.getObjectByName('J_Bip_C_Head') || undefined,
          leftUpperArm: cloned.getObjectByName('J_Bip_L_UpperArm') || undefined,
          rightUpperArm: cloned.getObjectByName('J_Bip_R_UpperArm') || undefined,
          leftLowerArm: cloned.getObjectByName('J_Bip_L_LowerArm') || undefined,
          rightLowerArm: cloned.getObjectByName('J_Bip_R_LowerArm') || undefined,
          leftHand: cloned.getObjectByName('J_Bip_L_Hand') || undefined,
          rightHand: cloned.getObjectByName('J_Bip_R_Hand') || undefined,
          leftUpperLeg: cloned.getObjectByName('J_Bip_L_UpperLeg') || undefined,
          rightUpperLeg: cloned.getObjectByName('J_Bip_R_UpperLeg') || undefined,
          leftLowerLeg: cloned.getObjectByName('J_Bip_L_LowerLeg') || undefined,
          rightLowerLeg: cloned.getObjectByName('J_Bip_R_LowerLeg') || undefined,
          leftFoot: cloned.getObjectByName('J_Bip_L_Foot') || undefined,
          rightFoot: cloned.getObjectByName('J_Bip_R_Foot') || undefined,
        };

        if (rig.hips) {
          baseHipsYRef.current = rig.hips.position.y;
        }

        // Initialize arms in relaxed athletic tactical stance
        if (rig.leftUpperArm) rig.leftUpperArm.rotation.set(0.05, 0.15, -1.22);
        if (rig.rightUpperArm) rig.rightUpperArm.rotation.set(0.05, -0.15, 1.22);
        if (rig.leftLowerArm) rig.leftLowerArm.rotation.set(0, -0.32, 0);
        if (rig.rightLowerArm) rig.rightLowerArm.rotation.set(0, 0.32, 0);

        setModelGroup(cloned);
        setBones(rig);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || 'Error loading VRM model');
      });

    return () => {
      active = false;
    };
  }, [url]);

  // Animation frame loop: walking swing, breathing, speaking halo
  useFrame((_, delta) => {
    // Animate loading rings while model is downloading
    if (loadingRingsRef.current && !modelGroup) {
      loadingRingsRef.current.rotation.y += delta * 2;
    }

    // Speaking halo pulsating animation
    if (speakingHaloRef.current) {
      if (isSpeaking) {
        speakingHaloRef.current.visible = true;
        const pulse = 1.0 + Math.sin(Date.now() * 0.008) * 0.15;
        speakingHaloRef.current.scale.set(pulse, 1, pulse);
        speakingHaloRef.current.rotation.y += delta * 1.5;
      } else {
        speakingHaloRef.current.visible = false;
      }
    }

    if (!bones) return;

    // Movement detection: instantaneous local input + props for remote multiplayer
    const isLocalMoving = Boolean(
      isLocalPlayer && Math.hypot(engineInput.moveX, engineInput.moveY) > 0.05
    );
    const moving = isLocalMoving || isMoving || animationState === 'walking' || animationState === 'running';
    const isSprinting = Boolean((isLocalPlayer && engineInput.sprint) || animationState === 'running');
    const grounded = isGrounded ?? true;

    // Advance gait cycle when moving, smoothly glide to rest when idle
    if (moving && grounded) {
      const cadence = isSprinting ? 11.5 : 7.2;
      walkCycleRef.current += delta * cadence;
    } else {
      walkCycleRef.current = THREE.MathUtils.lerp(
        walkCycleRef.current,
        Math.round(walkCycleRef.current / (Math.PI * 2)) * Math.PI * 2,
        Math.min(1, delta * 6)
      );
    }

    const stride = Math.sin(walkCycleRef.current);
    const strideCos = Math.cos(walkCycleRef.current);
    const baseHipsY = baseHipsYRef.current ?? (isFemale ? 0.72 : 1.02);

    let targetHipsY = baseHipsY;
    let targetHipsPosX = 0;
    let targetHipsRotY = 0;
    let targetHipsRotZ = 0;

    let targetSpineRotX = 0;
    let targetSpineRotY = 0;
    let targetSpineRotZ = 0;
    let targetHeadRotX = 0;
    let targetHeadRotY = 0;

    let targetLeftUpperLegX = 0;
    let targetRightUpperLegX = 0;
    let targetLeftLowerLegX = 0;
    let targetRightLowerLegX = 0;
    let targetLeftFootX = 0;
    let targetRightFootX = 0;

    let targetLeftUpperArmX = 0.05;
    let targetRightUpperArmX = 0.05;
    let targetLeftUpperArmY = 0.15;
    let targetRightUpperArmY = -0.15;
    let targetLeftUpperArmZ = -1.22;
    let targetRightUpperArmZ = 1.22;
    let targetLeftLowerArmY = -0.32;
    let targetRightLowerArmY = 0.32;

    if (!grounded) {
      // In-air jump pose (Free Fire style)
      targetHipsY = baseHipsY + 0.04;
      targetSpineRotX = 0.12;
      targetLeftUpperLegX = -0.35;
      targetRightUpperLegX = -0.22;
      targetLeftLowerLegX = 0.65;
      targetRightLowerLegX = 0.52;
      targetLeftUpperArmX = -0.35;
      targetRightUpperArmX = -0.35;
      targetLeftUpperArmZ = -0.95;
      targetRightUpperArmZ = 0.95;
      targetLeftLowerArmY = -0.55;
      targetRightLowerArmY = 0.55;
    } else if (moving) {
      // Free Fire / Battle Royale Athletic Locomotion Rig
      const legAmp = isSprinting ? 0.72 : 0.44;
      const armAmp = isSprinting ? 0.68 : 0.40;

      // 1. Pelvis / Hips (Vertical gait bobbing & natural pelvic rotation)
      const hipBob = Math.abs(stride) * (isSprinting ? 0.042 : 0.026);
      targetHipsY = baseHipsY - hipBob;
      targetHipsRotY = stride * (isSprinting ? 0.10 : 0.06);
      targetHipsRotZ = -strideCos * (isSprinting ? 0.035 : 0.02);

      // 2. Spine & Torso (Athletic forward lean & counter-rotation)
      targetSpineRotX = isSprinting ? 0.18 : 0.07;
      targetSpineRotY = -stride * (isSprinting ? 0.08 : 0.045);
      targetSpineRotZ = strideCos * 0.02;
      targetHeadRotX = -(targetSpineRotX * 0.6);
      targetHeadRotY = -targetSpineRotY * 0.7;

      // 3. Legs & Knees (Realistic human gait: knee flexes during backward push-off/recovery)
      targetLeftUpperLegX = -stride * legAmp;
      targetRightUpperLegX = stride * legAmp;

      if (targetLeftUpperLegX < 0) {
        // Left thigh swinging back: knee flexes to lift foot off floor
        targetLeftLowerLegX = Math.abs(targetLeftUpperLegX) * (isSprinting ? 1.5 : 1.1) + Math.max(0, -strideCos) * (isSprinting ? 0.45 : 0.25);
      } else {
        // Left thigh swinging forward: knee extends for heel plant
        targetLeftLowerLegX = Math.max(0, -strideCos) * (isSprinting ? 0.22 : 0.1);
      }
      targetLeftLowerLegX = Math.max(0, Math.min(1.35, targetLeftLowerLegX));

      if (targetRightUpperLegX < 0) {
        // Right thigh swinging back: knee flexes to lift foot off floor
        targetRightLowerLegX = Math.abs(targetRightUpperLegX) * (isSprinting ? 1.5 : 1.1) + Math.max(0, strideCos) * (isSprinting ? 0.45 : 0.25);
      } else {
        // Right thigh swinging forward: knee extends for heel plant
        targetRightLowerLegX = Math.max(0, strideCos) * (isSprinting ? 0.22 : 0.1);
      }
      targetRightLowerLegX = Math.max(0, Math.min(1.35, targetRightLowerLegX));

      targetLeftFootX = stride * (isSprinting ? 0.24 : 0.14);
      targetRightFootX = -stride * (isSprinting ? 0.24 : 0.14);

      // 4. Arms & Forearms (Counter-pumping opposite to legs with forward flexed elbows)
      targetLeftUpperArmX = -0.12 + stride * armAmp;
      targetRightUpperArmX = -0.12 - stride * armAmp;
      targetLeftUpperArmZ = isSprinting ? -1.05 : -1.18;
      targetRightUpperArmZ = isSprinting ? 1.05 : 1.18;
      targetLeftUpperArmY = 0.15 + stride * 0.08;
      targetRightUpperArmY = -0.15 + stride * 0.08;

      const leftForwardFlex = Math.max(0, -stride * armAmp);
      const rightForwardFlex = Math.max(0, stride * armAmp);
      targetLeftLowerArmY = -(isSprinting ? 0.85 : 0.55) - leftForwardFlex * 0.35;
      targetRightLowerArmY = (isSprinting ? 0.85 : 0.55) + rightForwardFlex * 0.35;
    } else {
      // Idle Breathing & Natural Tactical Rest Pose
      const breathTime = Date.now() * 0.002;
      targetHipsY = baseHipsY;
      targetHipsPosX = Math.sin(breathTime * 0.7) * 0.006;
      targetHipsRotZ = Math.sin(breathTime * 0.7) * 0.012;
      targetSpineRotX = Math.sin(breathTime) * 0.025;
    }

    // Smooth 60fps interpolation across all bones
    const lerpFactor = Math.min(1, delta * (moving ? 14 : 7));

    if (bones.hips) {
      bones.hips.position.y = THREE.MathUtils.lerp(bones.hips.position.y, targetHipsY, lerpFactor);
      bones.hips.position.x = THREE.MathUtils.lerp(bones.hips.position.x, targetHipsPosX, lerpFactor);
      bones.hips.rotation.y = THREE.MathUtils.lerp(bones.hips.rotation.y, targetHipsRotY, lerpFactor);
      bones.hips.rotation.z = THREE.MathUtils.lerp(bones.hips.rotation.z, targetHipsRotZ, lerpFactor);
    }
    if (bones.spine) {
      bones.spine.rotation.x = THREE.MathUtils.lerp(bones.spine.rotation.x, targetSpineRotX, lerpFactor);
      bones.spine.rotation.y = THREE.MathUtils.lerp(bones.spine.rotation.y, targetSpineRotY, lerpFactor);
      bones.spine.rotation.z = THREE.MathUtils.lerp(bones.spine.rotation.z, targetSpineRotZ, lerpFactor);
    }
    if (bones.head) {
      bones.head.rotation.x = THREE.MathUtils.lerp(bones.head.rotation.x, targetHeadRotX, lerpFactor);
      bones.head.rotation.y = THREE.MathUtils.lerp(bones.head.rotation.y, targetHeadRotY, lerpFactor);
    }
    if (bones.leftUpperLeg) {
      bones.leftUpperLeg.rotation.x = THREE.MathUtils.lerp(bones.leftUpperLeg.rotation.x, targetLeftUpperLegX, lerpFactor);
    }
    if (bones.rightUpperLeg) {
      bones.rightUpperLeg.rotation.x = THREE.MathUtils.lerp(bones.rightUpperLeg.rotation.x, targetRightUpperLegX, lerpFactor);
    }
    if (bones.leftLowerLeg) {
      bones.leftLowerLeg.rotation.x = THREE.MathUtils.lerp(bones.leftLowerLeg.rotation.x, targetLeftLowerLegX, lerpFactor);
    }
    if (bones.rightLowerLeg) {
      bones.rightLowerLeg.rotation.x = THREE.MathUtils.lerp(bones.rightLowerLeg.rotation.x, targetRightLowerLegX, lerpFactor);
    }
    if (bones.leftFoot) {
      bones.leftFoot.rotation.x = THREE.MathUtils.lerp(bones.leftFoot.rotation.x, targetLeftFootX, lerpFactor);
    }
    if (bones.rightFoot) {
      bones.rightFoot.rotation.x = THREE.MathUtils.lerp(bones.rightFoot.rotation.x, targetRightFootX, lerpFactor);
    }
    if (bones.leftUpperArm) {
      bones.leftUpperArm.rotation.x = THREE.MathUtils.lerp(bones.leftUpperArm.rotation.x, targetLeftUpperArmX, lerpFactor);
      bones.leftUpperArm.rotation.y = THREE.MathUtils.lerp(bones.leftUpperArm.rotation.y, targetLeftUpperArmY, lerpFactor);
      bones.leftUpperArm.rotation.z = THREE.MathUtils.lerp(bones.leftUpperArm.rotation.z, targetLeftUpperArmZ, lerpFactor);
    }
    if (bones.rightUpperArm) {
      bones.rightUpperArm.rotation.x = THREE.MathUtils.lerp(bones.rightUpperArm.rotation.x, targetRightUpperArmX, lerpFactor);
      bones.rightUpperArm.rotation.y = THREE.MathUtils.lerp(bones.rightUpperArm.rotation.y, targetRightUpperArmY, lerpFactor);
      bones.rightUpperArm.rotation.z = THREE.MathUtils.lerp(bones.rightUpperArm.rotation.z, targetRightUpperArmZ, lerpFactor);
    }
    if (bones.leftLowerArm) {
      bones.leftLowerArm.rotation.y = THREE.MathUtils.lerp(bones.leftLowerArm.rotation.y, targetLeftLowerArmY, lerpFactor);
    }
    if (bones.rightLowerArm) {
      bones.rightLowerArm.rotation.y = THREE.MathUtils.lerp(bones.rightLowerArm.rotation.y, targetRightLowerArmY, lerpFactor);
    }
  });

  return (
    <group ref={groupRef} userData={{ ignoreRaycast: true }}>
      {/* Speaking Halo Indicator */}
      <group
        ref={speakingHaloRef}
        position={[0, (isFemale ? 1.62 : 1.85) * baseScale, 0]}
        visible={false}
      >
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={speakingMaterial}>
          <ringGeometry args={[0.22, 0.28, 24]} />
        </mesh>
      </group>

      {/* Curator Gold Emblem Marker */}
      {isCurator && (
        <group position={[0, (isFemale ? 1.48 : 1.7) * baseScale, 0.15]}>
          <mesh>
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Loaded VRM Model */}
      {modelGroup && (
        <primitive
          object={modelGroup}
          scale={[baseScale, baseScale, baseScale]}
          position={[0, 0, 0]}
        />
      )}

      {/* Stylized Humanoid Loading Silhouette & Rotating Pulse Ring while downloading */}
      {!modelGroup && (
        <group position={[0, 0, 0]}>
          {/* Ground Loading Pulse Ring */}
          <group ref={loadingRingsRef} position={[0, 0.04, 0]}>
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              material={loadError ? loadingMaterials.errorRing : loadingMaterials.ring}
            >
              <ringGeometry args={[0.28, 0.36, 24]} />
            </mesh>
            <mesh
              rotation={[-Math.PI / 2, 0, Math.PI / 4]}
              material={loadError ? loadingMaterials.errorRing : loadingMaterials.ring}
            >
              <ringGeometry args={[0.42, 0.46, 24]} />
            </mesh>
            {downloadProgress > 0 && downloadProgress < 100 && (
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                scale={[downloadProgress / 100, downloadProgress / 100, 1]}
                material={loadingMaterials.ring}
              >
                <circleGeometry args={[0.26, 24]} />
              </mesh>
            )}
          </group>

          {/* Stylized Humanoid Placeholder */}
          {/* Head */}
          <mesh position={[0, 1.55, 0]} material={loadingMaterials.silhouette} castShadow>
            <sphereGeometry args={[0.16, 16, 16]} />
          </mesh>
          {/* Torso */}
          <mesh position={[0, 1.1, 0]} material={loadingMaterials.torso} castShadow>
            <boxGeometry args={[0.34, 0.52, 0.2]} />
          </mesh>
          {/* Left Leg */}
          <mesh position={[-0.09, 0.45, 0]} material={loadingMaterials.pants} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.72, 8]} />
          </mesh>
          {/* Right Leg */}
          <mesh position={[0.09, 0.45, 0]} material={loadingMaterials.pants} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.72, 8]} />
          </mesh>
          {/* Left Arm */}
          <mesh position={[-0.24, 1.1, 0]} material={loadingMaterials.torso}>
            <cylinderGeometry args={[0.05, 0.05, 0.46, 8]} />
          </mesh>
          {/* Right Arm */}
          <mesh position={[0.24, 1.1, 0]} material={loadingMaterials.torso}>
            <cylinderGeometry args={[0.05, 0.05, 0.46, 8]} />
          </mesh>
        </group>
      )}
    </group>
  );
}
