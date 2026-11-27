import { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { Compass, Footprints, Eye, RotateCcw, RotateCw, Maximize2 } from 'lucide-react';
import { EnvironmentLights } from '../engine/EnvironmentLights';
import { MemoryMuseumShell } from '../templates/MemoryMuseumShell';
import { LightingRig } from '../templates/LightingRig';
import { SceneObjectRenderer } from '../objects/SceneObjectRenderer';
import { PlayerController } from '../engine/physics/PlayerController';
import { useDesktopInput } from '../engine/input/useDesktopInput';
import { engineInput, addLookDelta } from '../engine/input/inputState';
import { StudioGizmo } from './StudioGizmo';
import { useStudioStore } from './useStudioStore';
import { useEngineStore } from '../../stores/useEngineStore';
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
  const isDraggingGizmo = useStudioStore((s) => s.isDraggingGizmo);
  const studioNavMode = useStudioStore((s) => s.studioNavMode);
  const { camera } = useThree();

  useFrame((_, delta) => {
    if (isDraggingGizmo || studioNavMode !== 'orbit') return;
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
  const studioNavMode = useStudioStore((s) => s.studioNavMode);
  const orbitControlsRef = useRef<any>(null);

  if (!scene) return null;

  return (
    <>
      <EnvironmentLights environment={scene.environment} />
      <LightingRig />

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
                if (!isDraggingGizmo) {
                  selectObject(target.id);
                }
              }}
            />
          ))}
        </group>

        {/* Studio 3D Gizmo */}
        <StudioGizmo />

        {/* Creator Avatar & Physics Controller: Always present in 3D museum */}
        <PlayerController
          spawnPosition={scene.spawn.position}
          spawnRotation={scene.spawn.rotation}
          driveCamera={studioNavMode === 'avatar'}
        />
      </Physics>

      {/* Free Orbit Controls only when in Orbit View mode */}
      {studioNavMode === 'orbit' && (
        <>
          <StudioKeyboardNavigation controlsRef={orbitControlsRef} />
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
        </>
      )}

      {/* Invisible background click plane to deselect */}
      {!isDraggingGizmo && (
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
  const studioNavMode = useStudioStore((s) => s.studioNavMode);
  const setStudioNavMode = useStudioStore((s) => s.setStudioNavMode);
  const cameraMode = useEngineStore((s) => s.cameraMode);
  const toggleCameraMode = useEngineStore((s) => s.toggleCameraMode);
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

  return (
    <div
      ref={containerRef}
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

      {/* Floating Studio Navigation & Avatar Walk Controls HUD */}
      <div className="absolute bottom-4 left-4 z-20 flex flex-wrap items-center gap-2 bg-neutral-900/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 text-white text-xs shadow-xl">
        {/* Creator Avatar Walk Mode Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setStudioNavMode('avatar');
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
            studioNavMode === 'avatar'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-white/10 hover:bg-white/20 text-neutral-300'
          }`}
          title="Move as Creator Avatar in museum (WASD to walk, Right-click to look)"
        >
          <Footprints className="w-4 h-4 text-amber-200" />
          <span>Creator Avatar</span>
        </button>

        {/* Orbit View Mode Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setStudioNavMode('orbit');
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
            studioNavMode === 'orbit'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-white/10 hover:bg-white/20 text-neutral-300'
          }`}
          title="Switch to Aerial Orbit Camera"
        >
          <Compass className="w-4 h-4 text-neutral-300" />
          <span>Orbit View</span>
        </button>

        {/* 1st / 3rd Person Toggle (V key) */}
        {studioNavMode === 'avatar' && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleCameraMode();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-medium bg-white/10 hover:bg-white/20 text-neutral-200 transition-colors"
              title="Toggle between 3rd-Person and 1st-Person Avatar View (V key)"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span>{cameraMode === 'third-person' ? '3rd Person' : '1st Person'}</span>
            </button>

            {/* Quick Camera Angle Turn Buttons */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                addLookDelta(Math.PI / 4, 0);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-medium bg-white/10 hover:bg-white/20 text-neutral-200 transition-colors cursor-pointer"
              title="Turn camera angle 45° left (or press Left Arrow key)"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Turn Left</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                addLookDelta(-Math.PI / 4, 0);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-medium bg-white/10 hover:bg-white/20 text-neutral-200 transition-colors cursor-pointer"
              title="Turn camera angle 45° right (or press Right Arrow key)"
            >
              <RotateCw className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Turn Right</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const canvas = containerRef.current?.querySelector('canvas');
                if (canvas && typeof canvas.requestPointerLock === 'function') {
                  canvas.requestPointerLock();
                }
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-medium bg-white/10 hover:bg-white/20 text-neutral-200 transition-colors cursor-pointer"
              title="Lock mouse cursor for 360° mouse look (Press Esc to release)"
            >
              <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Free Look</span>
            </button>
          </>
        )}

        <span className="text-white/30 hidden sm:inline">|</span>

        <span className="text-neutral-300 font-medium hidden lg:inline text-[11px]">
          {studioNavMode === 'avatar'
            ? 'WASD: Walk • Drag Mouse (Left or Right Click) or Arrow Keys: Rotate camera angle • Scroll: Zoom'
            : 'WASD / Drag: Pan & Orbit • Scroll: Zoom'}
        </span>
      </div>
    </div>
  );
}
