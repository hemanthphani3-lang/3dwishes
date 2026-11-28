import { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface VRMAvatarRendererProps {
  url: string;
  isCurator?: boolean;
  isSpeaking?: boolean;
  animationState?: 'idle' | 'walking' | 'running' | 'inspecting';
  isMoving?: boolean;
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
  leftUpperLeg?: THREE.Object3D;
  rightUpperLeg?: THREE.Object3D;
  leftLowerLeg?: THREE.Object3D;
  rightLowerLeg?: THREE.Object3D;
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
  gender,
}: VRMAvatarRendererProps) {
  const groupRef = useRef<THREE.Group>(null);
  const speakingHaloRef = useRef<THREE.Group>(null);
  const loadingRingsRef = useRef<THREE.Group>(null);
  const [modelGroup, setModelGroup] = useState<THREE.Group | null>(null);
  const [bones, setBones] = useState<BoneRig | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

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

        // Configure shadows & raycast ignore
        cloned.traverse((node) => {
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
          leftUpperLeg: cloned.getObjectByName('J_Bip_L_UpperLeg') || undefined,
          rightUpperLeg: cloned.getObjectByName('J_Bip_R_UpperLeg') || undefined,
          leftLowerLeg: cloned.getObjectByName('J_Bip_L_LowerLeg') || undefined,
          rightLowerLeg: cloned.getObjectByName('J_Bip_R_LowerLeg') || undefined,
        };

        // Initialize arms dropped naturally by the body in A-pose
        if (rig.leftUpperArm) rig.leftUpperArm.rotation.z = -1.25;
        if (rig.rightUpperArm) rig.rightUpperArm.rotation.z = 1.25;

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

    const moving = isMoving || animationState === 'walking' || animationState === 'running';

    if (moving) {
      const walkSpeed = animationState === 'running' ? 12 : 7;
      const t = Date.now() * 0.001 * walkSpeed;
      const angle = Math.sin(t) * 0.42;

      // Leg swings
      if (bones.leftUpperLeg) bones.leftUpperLeg.rotation.x = angle;
      if (bones.rightUpperLeg) bones.rightUpperLeg.rotation.x = -angle;

      // Slight knee bend on back-swing
      if (bones.leftLowerLeg) bones.leftLowerLeg.rotation.x = Math.max(0, -angle * 0.5);
      if (bones.rightLowerLeg) bones.rightLowerLeg.rotation.x = Math.max(0, angle * 0.5);

      // Arm swings while maintaining relaxed downward rest angle on Z
      if (bones.leftUpperArm) {
        bones.leftUpperArm.rotation.z = -1.25;
        bones.leftUpperArm.rotation.y = -angle * 0.5;
      }
      if (bones.rightUpperArm) {
        bones.rightUpperArm.rotation.z = 1.25;
        bones.rightUpperArm.rotation.y = -angle * 0.5;
      }

      // Slight spine counter-rotation
      if (bones.spine) {
        bones.spine.rotation.y = -angle * 0.1;
      }
    } else {
      // Return to resting idle pose with smooth lerp
      if (bones.leftUpperLeg) {
        bones.leftUpperLeg.rotation.x = THREE.MathUtils.lerp(bones.leftUpperLeg.rotation.x, 0, 0.1);
      }
      if (bones.rightUpperLeg) {
        bones.rightUpperLeg.rotation.x = THREE.MathUtils.lerp(bones.rightUpperLeg.rotation.x, 0, 0.1);
      }
      if (bones.leftLowerLeg) {
        bones.leftLowerLeg.rotation.x = THREE.MathUtils.lerp(bones.leftLowerLeg.rotation.x, 0, 0.1);
      }
      if (bones.rightLowerLeg) {
        bones.rightLowerLeg.rotation.x = THREE.MathUtils.lerp(bones.rightLowerLeg.rotation.x, 0, 0.1);
      }

      // Arms rest gently at sides
      if (bones.leftUpperArm) {
        bones.leftUpperArm.rotation.z = THREE.MathUtils.lerp(bones.leftUpperArm.rotation.z, -1.25, 0.1);
        bones.leftUpperArm.rotation.y = THREE.MathUtils.lerp(bones.leftUpperArm.rotation.y, 0, 0.1);
      }
      if (bones.rightUpperArm) {
        bones.rightUpperArm.rotation.z = THREE.MathUtils.lerp(bones.rightUpperArm.rotation.z, 1.25, 0.1);
        bones.rightUpperArm.rotation.y = THREE.MathUtils.lerp(bones.rightUpperArm.rotation.y, 0, 0.1);
      }

      // Subtle breathing motion on spine
      if (bones.spine) {
        const breath = Math.sin(Date.now() * 0.002) * 0.025;
        bones.spine.rotation.x = breath;
        bones.spine.rotation.y = THREE.MathUtils.lerp(bones.spine.rotation.y, 0, 0.1);
      }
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
