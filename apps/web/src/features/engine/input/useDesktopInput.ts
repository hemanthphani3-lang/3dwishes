import { useEffect, useRef } from 'react';
import {
  addLookDelta,
  queueInteract,
  queueJump,
  resetEngineInput,
  setMoveAxis,
  engineInput,
} from './inputState';
import { useEngineStore } from '../../../stores/useEngineStore';

const MOUSE_SENSITIVITY = 0.0022;

export function useDesktopInput(canvasContainerRef: React.RefObject<HTMLElement>) {
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const setPointerLocked = useEngineStore((s) => s.setPointerLocked);
  const toggleCameraMode = useEngineStore((s) => s.toggleCameraMode);

  useEffect(() => {
    const recomputeMoveAxis = () => {
      const keys = pressedKeysRef.current;
      const forward = keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0;
      const backward = keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
      const right = keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0;
      const left = keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0;

      setMoveAxis(right - left, forward - backward);
      engineInput.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    };

    const isInputFocused = () => {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select';
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isInputFocused()) return;

      if (event.code === 'Space' && !event.repeat) {
        event.preventDefault();
        queueJump();
      } else if (event.code === 'KeyE' && !event.repeat) {
        queueInteract();
      } else if (event.code === 'KeyV' && !event.repeat) {
        toggleCameraMode();
      }

      pressedKeysRef.current.add(event.code);
      recomputeMoveAxis();
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      pressedKeysRef.current.delete(event.code);
      recomputeMoveAxis();
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!document.pointerLockElement) return;
      addLookDelta(-event.movementX * MOUSE_SENSITIVITY, -event.movementY * MOUSE_SENSITIVITY);
    };

    const handlePointerLockChange = () => {
      const container = canvasContainerRef.current;
      const locked = Boolean(
        document.pointerLockElement &&
          container &&
          (document.pointerLockElement === container ||
            container.contains(document.pointerLockElement))
      );
      setPointerLocked(locked);
    };

    const handleBlur = () => {
      pressedKeysRef.current.clear();
      resetEngineInput();
      setPointerLocked(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      window.removeEventListener('blur', handleBlur);
      resetEngineInput();
    };
  }, [canvasContainerRef, setPointerLocked, toggleCameraMode]);
}
