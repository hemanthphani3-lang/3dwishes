import { useEffect, useMemo, useRef } from 'react';
import { SceneCanvas } from '../features/engine/SceneCanvas';
import { SandboxArena } from '../features/engine/SandboxArena';
import {
  MemoryMuseumArena,
  memoryMuseumShowcaseScene,
} from '../features/engine/MemoryMuseumArena';
import { EngineHUD } from '../features/engine/EngineHUD';
import { SceneLoadingOverlay } from '../features/engine/SceneLoadingOverlay';
import { TouchControlsOverlay } from '../features/engine/input/TouchControlsOverlay';
import { useDesktopInput } from '../features/engine/input/useDesktopInput';
import { resetEngineInput } from '../features/engine/input/inputState';
import { useEngineStore } from '../stores/useEngineStore';
import type { SceneData } from '@experience-platform/scene-schema';

export function EngineSandboxPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const resetEngineState = useEngineStore((s) => s.resetEngineState);
  const activeEnvironment = useEngineStore((s) => s.activeEnvironment);
  const lightingPreset = useEngineStore((s) => s.lightingPreset);

  useDesktopInput(containerRef);

  useEffect(() => {
    return () => {
      resetEngineInput();
      resetEngineState();
    };
  }, [resetEngineState]);

  // Construct scene with active lighting preset
  const sceneWithLighting: SceneData = useMemo(() => {
    return {
      ...memoryMuseumShowcaseScene,
      environment: {
        ...memoryMuseumShowcaseScene.environment,
        lightingPreset,
      },
    };
  }, [lightingPreset]);

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-ivory-200">
      <SceneLoadingOverlay />
      <SceneCanvas containerRef={containerRef}>
        {activeEnvironment === 'memory-museum' ? (
          <MemoryMuseumArena scene={sceneWithLighting} />
        ) : (
          <SandboxArena />
        )}
      </SceneCanvas>
      <EngineHUD />
      <TouchControlsOverlay />
    </div>
  );
}
