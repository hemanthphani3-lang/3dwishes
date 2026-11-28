import { useRef, useMemo, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { PlayerStateDTO } from '@experience-platform/multiplayer-protocol';
import { PlayerInterpolator } from './PlayerInterpolation';
import { AvatarMesh } from '../avatars/AvatarMesh';

export interface RemotePlayerAvatarProps {
  player: PlayerStateDTO;
  isCurator?: boolean;
}

/**
 * 3D Avatar for Remote Multiplayer Visitors
 * Features smooth interpolation, modular custom presets, and floating nameplates
 */
export function RemotePlayerAvatar({ player, isCurator }: RemotePlayerAvatarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  const [isMoving, setIsMoving] = useState(false);

  // Initialize interpolator once per player
  const interpolator = useMemo(() => {
    return new PlayerInterpolator(player.position, player.rotation);
  }, []);

  // Update interpolator when server sends new player transform
  useEffect(() => {
    interpolator.pushSnapshot(player.position, player.rotation, player.lastUpdated);
  }, [player.position, player.rotation, player.lastUpdated, interpolator]);

  // Frame loop: interpolate transforms and animate limb swing based on velocity
  useFrame((_, delta) => {
    if (!groupRef.current) return;

    const { position, rotation, velocity } = interpolator.update(delta);
    if (Number.isFinite(position[0]) && Number.isFinite(position[1]) && Number.isFinite(position[2])) {
      groupRef.current.position.set(position[0], position[1], position[2]);
    }
    if (Number.isFinite(rotation[1])) {
      groupRef.current.rotation.y = rotation[1];
    }

    const moving = velocity > 0.1 || player.animationState === 'walking' || player.animationState === 'running';
    if (moving !== isMoving) {
      setIsMoving(moving);
    }

    if (moving) {
      const walkSpeed = player.animationState === 'running' ? 12 : 7;
      const angle = Math.sin(Date.now() * 0.001 * walkSpeed) * 0.45;

      if (leftLegRef.current) leftLegRef.current.rotation.x = angle;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -angle;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -angle * 0.8;
      if (rightArmRef.current) rightArmRef.current.rotation.x = angle * 0.8;
    } else {
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, 0.1);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.1);
      if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, 0.1);
      if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, 0.1);
    }
  });

  return (
    <group ref={groupRef} position={player.position}>
      {/* Floating Visitor Nameplate Billboard */}
      <Html position={[0, 2.2, 0]} center distanceFactor={8} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="flex flex-col items-center pointer-events-none select-none transition-all">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-900/85 backdrop-blur-md text-white text-[11px] font-sans font-medium shadow-md border border-white/10 whitespace-nowrap">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                player.isSpeaking ? 'bg-emerald-400 animate-ping' : 'bg-emerald-400 animate-pulse'
              }`}
            />
            <span>{player.displayName}</span>
            {isCurator && (
              <span className="px-1.5 py-0.2 rounded-full text-[9px] uppercase font-bold tracking-wider bg-terracotta-500/90 text-white">
                Curator
              </span>
            )}
            {player.isSpeaking && (
              <span className="text-[10px] text-emerald-300">🎙️</span>
            )}
          </div>
          {player.animationState === 'inspecting' && (
            <span className="mt-0.5 text-[9px] text-amber-300 bg-neutral-900/80 px-1.5 py-0.2 rounded-full border border-amber-500/30">
              🔍 Inspecting Exhibit
            </span>
          )}
        </div>
      </Html>

      {/* Modular 3D Avatar Body */}
      <AvatarMesh
        avatarConfig={player.avatarConfig}
        isCurator={isCurator}
        isSpeaking={player.isSpeaking}
        animationState={player.animationState as any}
        isMoving={isMoving || player.animationState === 'walking' || player.animationState === 'running'}
        isLocalPlayer={false}
        leftLegRef={leftLegRef}
        rightLegRef={rightLegRef}
        leftArmRef={leftArmRef}
        rightArmRef={rightArmRef}
      />
    </group>
  );
}
