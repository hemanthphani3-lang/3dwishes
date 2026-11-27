import { useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RigidBody } from '@react-three/rapier';
import type { SceneObject, AudioPlayerContent } from '@experience-platform/scene-schema';

export interface AudioPlayerObjectProps {
  object: SceneObject;
  selected?: boolean;
  onClick?: () => void;
}

export function AudioPlayerObject({ object, selected, onClick }: AudioPlayerObjectProps) {
  const content = object.content as unknown as AudioPlayerContent;
  const [isPlaying, setIsPlaying] = useState(content.autoPlay || false);
  const vinylRef = useRef<THREE.Group>(null);
  const soundWaveRef = useRef<THREE.Mesh>(null);

  // Rotate vinyl disc and pulse soundwave when active
  useFrame((_, delta) => {
    if (vinylRef.current && isPlaying) {
      vinylRef.current.rotation.y += delta * 2.5;
    }
    if (soundWaveRef.current) {
      if (isPlaying) {
        const s = 1 + Math.sin(Date.now() * 0.006) * 0.15;
        soundWaveRef.current.scale.set(s, s, s);
      } else {
        soundWaveRef.current.scale.set(1, 1, 1);
      }
    }
  });

  const { position, rotation, scale } = object.transform;

  return (
    <RigidBody
      type="fixed"
      colliders="cuboid"
      position={position}
      rotation={rotation}
      scale={scale}
    >
      <group
        onClick={(e) => {
          e.stopPropagation();
          setIsPlaying((prev) => !prev);
          onClick?.();
        }}
        userData={{
          interactableId: object.id,
          interactableLabel: content.label || 'Audio Station',
          interactableDescription: `Press [E] to ${isPlaying ? 'pause' : 'listen to'} reflection.`,
        }}
      >
        {/* Wooden Cabinet Plinth */}
        <mesh castShadow receiveShadow position={[0, 0.45, 0]}>
          <boxGeometry args={[0.65, 0.9, 0.65]} />
          <meshStandardMaterial color="#4A2E18" roughness={0.6} />
        </mesh>

        {/* Decorative Plinth Base Moulding */}
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[0.74, 0.1, 0.74]} />
          <meshStandardMaterial color="#351F0E" roughness={0.7} />
        </mesh>

        {/* Decorative Plinth Top Moulding */}
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[0.72, 0.04, 0.72]} />
          <meshStandardMaterial color="#351F0E" roughness={0.7} />
        </mesh>

        {/* Brass Label Plaque on Front */}
        <mesh position={[0, 0.65, 0.33]}>
          <boxGeometry args={[0.36, 0.1, 0.015]} />
          <meshStandardMaterial color="#C8A97E" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Active Audio Indicator Light */}
        <mesh ref={soundWaveRef} position={[0, 0.8, 0.335]}>
          <sphereGeometry args={[0.02, 16, 16]} />
          <meshBasicMaterial color={isPlaying ? '#4ADE80' : '#EAB308'} />
        </mesh>

        {/* Turntable Platter Deck */}
        <mesh position={[0, 0.95, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.02, 32]} />
          <meshStandardMaterial color="#C8A97E" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Rotating Vinyl Record */}
        <group ref={vinylRef} position={[0, 0.965, 0]}>
          {/* Vinyl Disc */}
          <mesh>
            <cylinderGeometry args={[0.23, 0.23, 0.008, 32]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.4} />
          </mesh>
          {/* Vinyl Label */}
          <mesh position={[0, 0.005, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.002, 32]} />
            <meshStandardMaterial color="#C8A97E" roughness={0.5} />
          </mesh>
        </group>

        {/* Tone Arm Base & Arm */}
        <group position={[0.2, 0.96, 0.18]}>
          <mesh>
            <cylinderGeometry args={[0.02, 0.025, 0.03, 16]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Tone Arm Rod */}
          <mesh position={[-0.1, 0.04, -0.1]} rotation={[0, -Math.PI / 4, 0]}>
            <boxGeometry args={[0.22, 0.01, 0.01]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Vintage Acoustic Brass Horn */}
        <group position={[-0.16, 1.05, -0.12]} rotation={[0.25, 0.4, -0.1]}>
          {/* Horn Neck / Elbow */}
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.03, 0.02, 0.24, 16]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Flared Bell */}
          <mesh position={[0, 0.32, 0]}>
            <coneGeometry args={[0.24, 0.32, 32, 1, true]} />
            <meshStandardMaterial
              color="#D4AF37"
              metalness={0.85}
              roughness={0.25}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        {/* Selection Outline */}
        {selected && (
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[0.85, 1.5, 0.85]} />
            <meshBasicMaterial color="#D4AF37" wireframe transparent opacity={0.8} />
          </mesh>
        )}
      </group>
    </RigidBody>
  );
}
