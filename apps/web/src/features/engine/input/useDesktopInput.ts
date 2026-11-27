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
  const isRightMouseDownRef = useRef<boolean>(false);
  const setPointerLocked = useEngineStore((s) => s.setPointerLocked);
  const toggleCameraMode = useEngineStore((s) => s.toggleCameraMode);
  const adjustCameraDistance = useEngineStore((s) => s.adjustCameraDistance);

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

    const handleMouseDown = (event: MouseEvent) => {
      if (event.button === 2) {
        isRightMouseDownRef.current = true;
      }
    };

    const handleMouseUp = (event: MouseEvent) => {
      if (event.button === 2) {
        isRightMouseDownRef.current = false;
      }
    };

    const handleMouseMove = (event: MouseEvent) => {
      const isLocked = Boolean(document.pointerLockElement);
      const isRightDrag = isRightMouseDownRef.current || (event.buttons & 2) === 2;
      if (isLocked || isRightDrag) {
        addLookDelta(-event.movementX * MOUSE_SENSITIVITY, -event.movementY * MOUSE_SENSITIVITY);
      }
    };

    const handleContextMenu = (event: MouseEvent) => {
      const container = canvasContainerRef.current;
      if (container && (container === event.target || container.contains(event.target as Node))) {
        event.preventDefault();
      }
    };

    const handleWheel = (event: WheelEvent) => {
      const container = canvasContainerRef.current;
      if (container && (container === event.target || container.contains(event.target as Node))) {
        adjustCameraDistance(event.deltaY * 0.003);
      }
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
      isRightMouseDownRef.current = false;
      resetEngineInput();
      setPointerLocked(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('wheel', handleWheel, { passive: true });
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('wheel', handleWheel);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      window.removeEventListener('blur', handleBlur);
      resetEngineInput();
    };
  }, [canvasContainerRef, setPointerLocked, toggleCameraMode, adjustCameraDistance]);
}
