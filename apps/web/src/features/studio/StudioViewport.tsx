import { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { EnvironmentLights } from '../engine/EnvironmentLights';
import { MemoryMuseumShell } from '../templates/MemoryMuseumShell';
import { SceneObjectRenderer } from '../objects/SceneObjectRenderer';
import { PlayerController } from '../engine/physics/PlayerController';
import { StudioGizmo } from './StudioGizmo';
import { useStudioStore } from './useStudioStore';
import { Spinner } from '../../components/ui';

interface StudioSceneContentProps {
  onDeselect: () => void;
}

function StudioSceneContent({ onDeselect }: StudioSceneContentProps) {
  const scene = useStudioStore((s) => s.scene);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const selectObject = useStudioStore((s) => s.selectObject);
  const isDraggingGizmo = useStudioStore((s) => s.isDraggingGizmo);
  const isPreviewMode = useStudioStore((s) => s.isPreviewMode);

  if (!scene) return null;

  return (
    <>
      <EnvironmentLights environment={scene.environment} />

      <Physics gravity={[0, -9.81, 0]}>
        {/* Museum architectural structure */}
        <MemoryMuseumShell />

        {/* Scene objects */}
        <group>
          {scene.objects.map((obj) => (
            <SceneObjectRenderer
              key={obj.id}
              object={obj}
              selected={obj.id === selectedObjectId}
              onSelect={(target) => {
                if (!isDraggingGizmo && !isPreviewMode) {
                  selectObject(target.id);
                }
              }}
            />
          ))}
        </group>

        {/* Studio 3D Gizmo */}
        <StudioGizmo />

        {/* First-Person Controller in Preview Mode */}
        {isPreviewMode && (
          <PlayerController
            spawnPosition={scene.spawn.position}
            spawnRotation={scene.spawn.rotation}
          />
        )}
      </Physics>

      {/* Orbit Controls in Studio Mode */}
      {!isPreviewMode && (
        <OrbitControls
          makeDefault
          enabled={!isDraggingGizmo}
          dampingFactor={0.08}
          minDistance={1.5}
          maxDistance={35}
          maxPolarAngle={Math.PI / 2.05}
          target={[0, 1.6, 0]}
        />
      )}

      {/* Invisible background click plane to deselect */}
      {!isPreviewMode && !isDraggingGizmo && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.01, 0]}
          onClick={(e) => {
            // Only deselect if clicked the floor background directly
            if (e.delta < 5) {
              onDeselect();
            }
          }}
          visible={false}
        >
          <planeGeometry args={[100, 100]} />
          <meshBasicMaterial />
        </mesh>
      )}
    </>
  );
}

export function StudioViewport() {
  const scene = useStudioStore((s) => s.scene);
  const selectObject = useStudioStore((s) => s.selectObject);
  const isDraggingGizmo = useStudioStore((s) => s.isDraggingGizmo);
  const containerRef = useRef<HTMLDivElement>(null);

  if (!scene) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-ivory-100">
        <Spinner label="Loading Creator Studio..." />
      </div>
    );
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    // If clicking on empty canvas background, deselect object
    if (e.target === containerRef.current?.querySelector('canvas') && !isDraggingGizmo) {
      // allow raycaster to check if hit object
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      className="relative w-full h-full bg-[#1A1612] overflow-hidden select-none"
    >
      <Suspense
        fallback={
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-ivory-100/80">
            <Spinner label="Rendering 3D Space..." />
          </div>
        }
      >
        <Canvas
          shadows
          camera={{ fov: 50, near: 0.1, far: 250, position: [0, 4, 12] }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
        >
          <StudioSceneContent onDeselect={() => selectObject(null)} />
        </Canvas>
      </Suspense>
    </div>
  );
}
