import { useEffect, useRef } from 'react';
import { SceneCanvas } from '../features/engine/SceneCanvas';
import { SandboxArena } from '../features/engine/SandboxArena';
import { EngineHUD } from '../features/engine/EngineHUD';
import { SceneLoadingOverlay } from '../features/engine/SceneLoadingOverlay';
import { TouchControlsOverlay } from '../features/engine/input/TouchControlsOverlay';
import { useDesktopInput } from '../features/engine/input/useDesktopInput';
import { resetEngineInput } from '../features/engine/input/inputState';
import { useEngineStore } from '../stores/useEngineStore';

export function EngineSandboxPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const resetEngineState = useEngineStore((s) => s.resetEngineState);

  useDesktopInput(containerRef);

  useEffect(() => {
    return () => {
      resetEngineInput();
      resetEngineState();
    };
  }, [resetEngineState]);

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-ivory-200">
      <SceneLoadingOverlay />
      <SceneCanvas containerRef={containerRef}>
        <SandboxArena />
      </SceneCanvas>
      <EngineHUD />
      <TouchControlsOverlay />
    </div>
  );
}
