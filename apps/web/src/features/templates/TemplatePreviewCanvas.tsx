import { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { EnvironmentLights } from '../engine/EnvironmentLights';
import { MemoryMuseumShell } from './MemoryMuseumShell';
import { SceneObjectRenderer } from '../objects/SceneObjectRenderer';
import { defaultMemoryMuseumScene } from '@experience-platform/template-memory-museum';
import { Spinner } from '../../components/ui';

interface TurntableProps {
  autoRotate?: boolean;
}

function Turntable({ autoRotate = true }: TurntableProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current && autoRotate) {
      groupRef.current.rotation.y += delta * 0.15;
    }
  });

  return (
    <group ref={groupRef}>
      <MemoryMuseumShell />
      {defaultMemoryMuseumScene.objects.map((obj) => (
        <SceneObjectRenderer key={obj.id} object={obj} />
      ))}
    </group>
  );
}

export interface TemplatePreviewCanvasProps {
  className?: string;
  autoRotate?: boolean;
}

export function TemplatePreviewCanvas({
  className = 'w-full h-64 md:h-80 rounded-xl overflow-hidden shadow-card border border-ivory-300 relative',
  autoRotate = true,
}: TemplatePreviewCanvasProps) {
  return (
    <div className={className}>
      <Suspense
        fallback={
          <div className="absolute inset-0 bg-ivory-100 flex items-center justify-center">
            <Spinner label="Loading 3D Preview..." />
          </div>
        }
      >
        <Canvas
          camera={{ position: [0, 7, 16], fov: 45 }}
          gl={{ antialias: true, powerPreference: 'default' }}
        >
          <EnvironmentLights environment={defaultMemoryMuseumScene.environment} />
          <Physics gravity={[0, -9.81, 0]}>
            <Turntable autoRotate={autoRotate} />
          </Physics>
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={Math.PI / 2.2}
          />
        </Canvas>
      </Suspense>
    </div>
  );
}
