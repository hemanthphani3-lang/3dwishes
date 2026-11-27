import { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { Compass, Footprints } from 'lucide-react';
import { EnvironmentLights } from '../engine/EnvironmentLights';
import { MemoryMuseumShell } from '../templates/MemoryMuseumShell';
import { SceneObjectRenderer } from '../objects/SceneObjectRenderer';
import { PlayerController } from '../engine/physics/PlayerController';
import { useDesktopInput } from '../engine/input/useDesktopInput';
import { engineInput } from '../engine/input/inputState';
import { StudioGizmo } from './StudioGizmo';
import { useStudioStore } from './useStudioStore';
import { Spinner } from '../../components/ui';

interface StudioSceneContentProps {
  onDeselect: () => void;
}

/**
 * Smooth keyboard navigation (WASD/Arrows) for Studio Camera mode.
 * Synchronizes OrbitControls target with camera translation so camera angle remains constant.
 */
function StudioKeyboardNavigation({
  controlsRef,
}: {
  controlsRef: React.RefObject<any>;
}) {
  const isPreviewMode = useStudioStore((s) => s.isPreviewMode);
  const isDraggingGizmo = useStudioStore((s) => s.isDraggingGizmo);
  const { camera } = useThree();

  useFrame((_, delta) => {
    if (isPreviewMode || isDraggingGizmo) return;
    const moveX = engineInput.moveX;
    const moveY = engineInput.moveY;
    if (moveX === 0 && moveY === 0) return;

    const speed = (engineInput.sprint ? 16 : 8) * delta;

    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0.001) {
      forward.normalize();
    } else {
      forward.set(0, 0, -1);
    }

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const moveDelta = new THREE.Vector3();
    moveDelta.addScaledVector(forward, moveY * speed);
    moveDelta.addScaledVector(right, moveX * speed);

    camera.position.add(moveDelta);

    const controls = controlsRef.current;
    if (controls?.target) {
      controls.target.add(moveDelta);
    }
  });

  return null;
}

function StudioSceneContent({ onDeselect }: StudioSceneContentProps) {
  const scene = useStudioStore((s) => s.scene);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const selectObject = useStudioStore((s) => s.selectObject);
  const isDraggingGizmo = useStudioStore((s) => s.isDraggingGizmo);
  const isPreviewMode = useStudioStore((s) => s.isPreviewMode);
  const orbitControlsRef = useRef<any>(null);

  if (!scene) return null;

  return (
    <>
      <EnvironmentLights environment={scene.environment} />

      <Physics gravity={[0, -18, 0]}>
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

        {/* First-Person Controller in Walk/Preview Mode */}
        {isPreviewMode && (
          <PlayerController
            spawnPosition={scene.spawn.position}
            spawnRotation={scene.spawn.rotation}
          />
        )}
      </Physics>

      {/* Keyboard WASD mover for Studio Camera */}
      {!isPreviewMode && <StudioKeyboardNavigation controlsRef={orbitControlsRef} />}

      {/* Orbit Controls in Studio Mode */}
      {!isPreviewMode && (
        <OrbitControls
          ref={orbitControlsRef}
          makeDefault
          enabled={!isDraggingGizmo}
          dampingFactor={0.08}
          minDistance={1.0}
          maxDistance={45}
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
  const isPreviewMode = useStudioStore((s) => s.isPreviewMode);
  const setIsPreviewMode = useStudioStore((s) => s.setIsPreviewMode);
  const containerRef = useRef<HTMLDivElement>(null);

  // Hook desktop keyboard (WASD/arrows/space) and mouse listeners
  useDesktopInput(containerRef);

  if (!scene) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-ivory-100">
        <Spinner label="Loading Creator Studio..." />
      </div>
    );
  }

  const handleContainerClick = () => {
    if (isPreviewMode) {
      const canvas = containerRef.current?.querySelector('canvas');
      if (canvas && typeof canvas.requestPointerLock === 'function' && !document.pointerLockElement) {
        canvas.requestPointerLock();
      }
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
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
          camera={{ fov: 50, near: 0.1, far: 250, position: [0, 2.5, 9] }}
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

      {/* Floating Studio Navigation & Walk Mode Controls HUD */}
      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 bg-neutral-900/85 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 text-white text-xs shadow-xl">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsPreviewMode(!isPreviewMode);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
            isPreviewMode
              ? 'bg-amber-600 text-white shadow-xs hover:bg-amber-700'
              : 'bg-white/15 hover:bg-white/25 text-neutral-100'
          }`}
          title={isPreviewMode ? 'Switch to Studio Orbit View' : 'Walk inside museum as an avatar'}
        >
          {isPreviewMode ? <Footprints className="w-4 h-4 text-amber-200" /> : <Compass className="w-4 h-4 text-neutral-300" />}
          <span>{isPreviewMode ? 'Walk Mode Active' : 'Walk Inside Museum'}</span>
        </button>

        <span className="text-white/30">|</span>

        <span className="text-neutral-300 font-medium hidden sm:inline text-[11px]">
          {isPreviewMode
            ? 'WASD: Walk • Mouse: Look • Space: Jump • Esc: Release cursor'
            : 'WASD / Right-click: Pan & Fly • Left-click: Orbit • Scroll: Zoom'}
        </span>
      </div>
    </div>
  );
}

