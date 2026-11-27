import { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { PlayerStateDTO } from '@experience-platform/multiplayer-protocol';
import { PlayerInterpolator } from './PlayerInterpolation';

export interface RemotePlayerAvatarProps {
  player: PlayerStateDTO;
  isCurator?: boolean;
}

/**
 * 3D Avatar for Remote Multiplayer Visitors
 * Features smooth interpolation, procedural limb animations, and floating nameplates
 */
export function RemotePlayerAvatar({ player, isCurator }: RemotePlayerAvatarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  // Initialize interpolator once per player
  const interpolator = useMemo(() => {
    return new PlayerInterpolator(player.position, player.rotation);
  }, []);

  // Update interpolator when server sends new player transform
  useEffect(() => {
    interpolator.pushSnapshot(player.position, player.rotation, player.lastUpdated);
  }, [player.position, player.rotation, player.lastUpdated, interpolator]);

  const { avatarConfig } = player;
  const skinTone = avatarConfig?.skinTone || '#E4B382';
  const clothingColor = avatarConfig?.clothingColor || '#2C2219';
  const hairColor = avatarConfig?.hairColor || '#3D352E';

  // Materials cached per player
  const materials = useMemo(() => {
    return {
      skin: new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.6 }),
      clothing: new THREE.MeshStandardMaterial({ color: clothingColor, roughness: 0.7 }),
      hair: new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8 }),
      pants: new THREE.MeshStandardMaterial({ color: '#2B2B2B', roughness: 0.8 }),
      shoes: new THREE.MeshStandardMaterial({ color: '#1A1A1A', roughness: 0.5 }),
    };
  }, [skinTone, clothingColor, hairColor]);

  // Frame loop: interpolate transforms and animate limb swing based on velocity
  useFrame((_, delta) => {
    if (!groupRef.current) return;

    const { position, rotation, velocity } = interpolator.update(delta);
    groupRef.current.position.set(position[0], position[1], position[2]);
    groupRef.current.rotation.y = rotation[1];

    const isMoving = velocity > 0.1 || player.animationState === 'walking' || player.animationState === 'running';

    if (isMoving) {
      const walkSpeed = player.animationState === 'running' ? 12 : 7;
      const angle = Math.sin(Date.now() * 0.001 * walkSpeed) * 0.45;

      if (leftLegRef.current) leftLegRef.current.rotation.x = angle;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -angle;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -angle * 0.8;
      if (rightArmRef.current) rightArmRef.current.rotation.x = angle * 0.8;
    } else {
      // Idle return to neutral
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, 0.1);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.1);
      if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, 0.1);
      if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, 0.1);
    }
  });

  return (
    <group ref={groupRef} position={player.position}>
      {/* Floating Visitor Nameplate Billboard */}
      <Html position={[0, 2.2, 0]} center distanceFactor={8} zIndexRange={[100, 0]}>
        <div className="flex flex-col items-center pointer-events-none select-none transition-all">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-900/85 backdrop-blur-md text-white text-[11px] font-sans font-medium shadow-md border border-white/10 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{player.displayName}</span>
            {isCurator && (
              <span className="px-1.5 py-0.2 rounded-full text-[9px] uppercase font-bold tracking-wider bg-terracotta-500/90 text-white">
                Curator
              </span>
            )}
          </div>
          {player.animationState === 'inspecting' && (
            <span className="mt-0.5 text-[9px] text-amber-300 bg-neutral-900/80 px-1.5 py-0.2 rounded-full border border-amber-500/30">
              🔍 Inspecting Exhibit
            </span>
          )}
        </div>
      </Html>

      {/* Head */}
      <mesh position={[0, 1.62, 0]} material={materials.skin} castShadow>
        <sphereGeometry args={[0.16, 16, 16]} />
      </mesh>

      {/* Hair */}
      <mesh position={[0, 1.72, -0.02]} material={materials.hair}>
        <sphereGeometry args={[0.17, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
      </mesh>

      {/* Torso / Jacket */}
      <mesh position={[0, 1.15, 0]} material={materials.clothing} castShadow>
        <boxGeometry args={[0.38, 0.55, 0.22]} />
      </mesh>

      {/* Left Arm */}
      <group position={[-0.26, 1.35, 0]}>
        <mesh ref={leftArmRef} position={[0, -0.22, 0]} material={materials.clothing}>
          <cylinderGeometry args={[0.055, 0.055, 0.44, 8]} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group position={[0.26, 1.35, 0]}>
        <mesh ref={rightArmRef} position={[0, -0.22, 0]} material={materials.clothing}>
          <cylinderGeometry args={[0.055, 0.055, 0.44, 8]} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group position={[-0.1, 0.85, 0]}>
        <mesh ref={leftLegRef} position={[0, -0.38, 0]} material={materials.pants} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.72, 8]} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group position={[0.1, 0.85, 0]}>
        <mesh ref={rightLegRef} position={[0, -0.38, 0]} material={materials.pants} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.72, 8]} />
        </mesh>
      </group>

      {/* Shoes */}
      <mesh position={[-0.1, 0.05, 0.04]} material={materials.shoes}>
        <boxGeometry args={[0.12, 0.1, 0.2]} />
      </mesh>
      <mesh position={[0.1, 0.05, 0.04]} material={materials.shoes}>
        <boxGeometry args={[0.12, 0.1, 0.2]} />
      </mesh>
    </group>
  );
}
