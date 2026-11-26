import { Suspense, useEffect, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { GRAPHICS_PRESETS, useEngineStore } from '../../stores/useEngineStore';
import { Alert, Button } from '../../components/ui';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';

export interface SceneCanvasProps {
  children: ReactNode;
  containerRef: React.RefObject<HTMLDivElement>;
}

function PhysicsReadySignal() {
  const setEngineReady = useEngineStore((s) => s.setEngineReady);

  useEffect(() => {
    setEngineReady(true);
    return () => {
      setEngineReady(false);
    };
  }, [setEngineReady]);

  return null;
}

export function SceneCanvas({ children, containerRef }: SceneCanvasProps) {
  const graphicsQuality = useEngineStore((s) => s.graphicsQuality);
  const isTouchDevice = useEngineStore((s) => s.isTouchDevice);
  const preset = GRAPHICS_PRESETS[graphicsQuality];

  const [contextLost, setContextLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);

  const handleRequestPointerLock = () => {
    if (isTouchDevice) return;
    const container = containerRef.current;
    if (!container || document.pointerLockElement) return;
    const canvas = container.querySelector('canvas');
    if (canvas && typeof canvas.requestPointerLock === 'function') {
      try {
        void canvas.requestPointerLock();
      } catch {
        // Ignore browser gesture rejections cleanly
      }
    }
  };

  return (
    <CanvasErrorBoundary onRetry={() => setCanvasKey((k) => k + 1)}>
      <div
        ref={containerRef}
        onClick={handleRequestPointerLock}
        className="relative w-full h-full bg-ivory-200 overflow-hidden select-none"
      >
        {contextLost && (
          <div className="absolute inset-0 z-50 bg-ivory-100/95 flex items-center justify-center p-6">
            <div className="max-w-sm space-y-4">
              <Alert variant="warning" title="WebGL Context Interrupted">
                Your graphics driver temporarily suspended the 3D context.
              </Alert>
              <Button
                fullWidth
                onClick={() => {
                  setContextLost(false);
                  setCanvasKey((k) => k + 1);
                }}
              >
                Restore 3D Viewport
              </Button>
            </div>
          </div>
        )}

        <Canvas
          key={canvasKey}
          shadows={preset.shadows}
          dpr={preset.dpr}
          camera={{ fov: 60, near: 0.1, far: 250, position: [0, 1.75, 7] }}
          gl={{
            antialias: preset.antialias,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener('webglcontextlost', onLost, false);
            canvas.addEventListener('webglcontextrestored', onRestored, false);
          }}
        >
          <color attach="background" args={['#F4EFE6']} />
          <fog attach="fog" args={['#F4EFE6', 25, 75]} />

          <Suspense fallback={null}>
            <Physics gravity={[0, -18, 0]} timeStep={1 / 60}>
              <PhysicsReadySignal />
              {children}
            </Physics>
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
