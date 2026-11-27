import { Suspense, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import type { AvatarLoadout } from '@experience-platform/avatar-types';
import { STUDIO_CAMERA_PRESETS, type StudioCameraPreset } from '@experience-platform/avatar-config';

/** Lightweight procedural avatar for the studio preview */
function ProceduralAvatarPreview({ loadout }: { loadout: AvatarLoadout }) {
  const groupRef = useRef<THREE.Group>(null);

  const materials = useMemo(() => ({
    skin: new THREE.MeshStandardMaterial({ color: loadout.colors.skin, roughness: 0.55 }),
    hair: new THREE.MeshStandardMaterial({ color: loadout.colors.hair, roughness: 0.8 }),
    top: new THREE.MeshStandardMaterial({ color: loadout.colors.top, roughness: 0.6 }),
    bottom: new THREE.MeshStandardMaterial({ color: loadout.colors.bottom, roughness: 0.75 }),
    shoes: new THREE.MeshStandardMaterial({ color: loadout.colors.shoes, roughness: 0.45 }),
    accent: new THREE.MeshStandardMaterial({ color: loadout.colors.accent, roughness: 0.2, metalness: 0.9 }),
  }), [loadout.colors]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.position.y = Math.sin(t * 1.5) * 0.008;
  });

  return (
    <group ref={groupRef} position={[0, -0.9, 0]}>
      {/* Head */}
      <mesh position={[0, 1.62, 0]} material={materials.skin} castShadow>
        <sphereGeometry args={[0.16, 20, 20]} />
      </mesh>

      {/* Hair — pompadour */}
      <group position={[0, 1.68, -0.01]}>
        <mesh material={materials.hair}>
          <sphereGeometry args={[0.17, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        </mesh>
        <mesh position={[-0.06, 0.04, 0.04]} rotation={[0.2, -0.3, 0.1]} material={materials.hair}>
          <boxGeometry args={[0.12, 0.04, 0.14]} />
        </mesh>
      </group>

      {/* Torso */}
      <mesh position={[0, 1.15, 0]} material={materials.top} castShadow>
        <boxGeometry args={[0.38, 0.55, 0.22]} />
      </mesh>

      {/* Shirt collar accent */}
      <mesh position={[0, 1.39, 0.115]} material={materials.accent}>
        <boxGeometry args={[0.14, 0.08, 0.02]} />
      </mesh>

      {/* Left arm */}
      <group position={[-0.26, 1.35, 0]}>
        <mesh position={[0, -0.22, 0]} material={materials.top}>
          <cylinderGeometry args={[0.055, 0.055, 0.44, 8]} />
        </mesh>
      </group>

      {/* Right arm */}
      <group position={[0.26, 1.35, 0]}>
        <mesh position={[0, -0.22, 0]} material={materials.top}>
          <cylinderGeometry args={[0.055, 0.055, 0.44, 8]} />
        </mesh>
      </group>

      {/* Legs */}
      <group position={[-0.1, 0.85, 0]}>
        <mesh position={[0, -0.38, 0]} material={materials.bottom} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.72, 10]} />
        </mesh>
      </group>
      <group position={[0.1, 0.85, 0]}>
        <mesh position={[0, -0.38, 0]} material={materials.bottom} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.72, 10]} />
        </mesh>
      </group>

      {/* Shoes */}
      <mesh position={[-0.1, 0.05, 0.04]} material={materials.shoes}>
        <boxGeometry args={[0.12, 0.1, 0.22]} />
      </mesh>
      <mesh position={[0.1, 0.05, 0.04]} material={materials.shoes}>
        <boxGeometry args={[0.12, 0.1, 0.22]} />
      </mesh>

      {/* Glasses accent */}
      {loadout.accessoryId === 'acc_glasses' && (
        <group position={[0, 1.62, 0.158]}>
          <mesh position={[-0.055, 0, 0]} material={materials.accent}>
            <torusGeometry args={[0.028, 0.005, 8, 18]} />
          </mesh>
          <mesh position={[0.055, 0, 0]} material={materials.accent}>
            <torusGeometry args={[0.028, 0.005, 8, 18]} />
          </mesh>
          <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.accent}>
            <cylinderGeometry args={[0.004, 0.004, 0.04, 6]} />
          </mesh>
        </group>
      )}
    </group>
  );
}




export interface AvatarStudioCanvasProps {
  loadout: AvatarLoadout;
  cameraPreset?: StudioCameraPreset;
  autoRotate?: boolean;
}

export function AvatarStudioCanvas({
  loadout,
  cameraPreset = 'FULL_BODY',
  autoRotate = true,
}: AvatarStudioCanvasProps) {
  const orbitRef = useRef<any>(null);
  const presetData = STUDIO_CAMERA_PRESETS[cameraPreset];

  return (
    <Canvas
      shadows
      camera={{ position: presetData.position as [number, number, number], fov: presetData.fov }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: 'transparent' }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[2, 4, 3]}
        intensity={2.0}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-2, 2, -1]} intensity={0.8} color="#FFF5E0" />
      <pointLight position={[0, 0.5, 2]} intensity={0.4} color="#E8F4FD" />

      <Suspense fallback={null}>
        <ProceduralAvatarPreview loadout={loadout} />
        <ContactShadows
          position={[0, -0.9, 0]}
          opacity={0.4}
          scale={3}
          blur={2.5}
          far={4}
          color="#000000"
        />
        <Environment preset="studio" />
      </Suspense>

      <OrbitControls
        ref={orbitRef}
        target={presetData.target as [number, number, number]}
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 1.6}
        autoRotate={autoRotate}
        autoRotateSpeed={1.8}
      />
    </Canvas>
  );
}
