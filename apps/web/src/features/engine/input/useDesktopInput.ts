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
import { useStudioStore } from '../../studio/useStudioStore';

const MOUSE_SENSITIVITY = 0.0024;

export function useDesktopInput(canvasContainerRef: React.RefObject<HTMLElement>) {
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const isMouseDownRef = useRef<boolean>(false);
  const lastMousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const setPointerLocked = useEngineStore((s) => s.setPointerLocked);
  const toggleCameraMode = useEngineStore((s) => s.toggleCameraMode);
  const adjustCameraDistance = useEngineStore((s) => s.adjustCameraDistance);

  useEffect(() => {
    const isInputFocused = () => {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select';
    };

    const recomputeMoveAxis = () => {
      const keys = pressedKeysRef.current;
      // W, A, S, D for avatar walking / strafing
      const forward = keys.has('KeyW') ? 1 : 0;
      const backward = keys.has('KeyS') ? 1 : 0;
      const right = keys.has('KeyD') ? 1 : 0;
      const left = keys.has('KeyA') ? 1 : 0;

      setMoveAxis(right - left, forward - backward);
      engineInput.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isInputFocused()) return;

      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        queueJump();
      } else if (event.code === 'KeyE' && !event.repeat) {
        queueInteract();
      } else if (event.code === 'KeyV' && !event.repeat) {
        toggleCameraMode();
      }

      // Prevent page scrolling when using arrow keys for camera rotation
      if (event.code.startsWith('Arrow')) {
        event.preventDefault();
      }

      pressedKeysRef.current.add(event.code);
      recomputeMoveAxis();
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      pressedKeysRef.current.delete(event.code);
      recomputeMoveAxis();
    };

    // Smooth continuous camera turn loop for keyboard Arrow keys
    let animationFrameId: number;
    let lastTime = performance.now();

    const turnLoop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const keys = pressedKeysRef.current;
      if (!isInputFocused()) {
        let yawDelta = 0;
        let pitchDelta = 0;
        const turnSpeed = 2.4; // radians per second (~140 deg/s)

        if (keys.has('ArrowLeft')) yawDelta += turnSpeed * dt;
        if (keys.has('ArrowRight')) yawDelta -= turnSpeed * dt;
        if (keys.has('ArrowUp')) pitchDelta += turnSpeed * 0.75 * dt;
        if (keys.has('ArrowDown')) pitchDelta -= turnSpeed * 0.75 * dt;

        if (yawDelta !== 0 || pitchDelta !== 0) {
          addLookDelta(yawDelta, pitchDelta);
        }
      }

      animationFrameId = requestAnimationFrame(turnLoop);
    };

    animationFrameId = requestAnimationFrame(turnLoop);

    const handleMouseDown = (event: MouseEvent) => {
      const container = canvasContainerRef.current;
      if (!container || !container.contains(event.target as Node)) return;

      const targetEl = event.target as HTMLElement;
      if (targetEl.closest('button, input, textarea, select, a, [role="button"]')) return;

      // Both Left Click (0) and Right Click (2) initiate drag camera rotation
      if (event.button === 0 || event.button === 2) {
        isMouseDownRef.current = true;
        lastMousePosRef.current = { x: event.clientX, y: event.clientY };
      }
    };

    const handleMouseUp = () => {
      isMouseDownRef.current = false;
    };

    const handleMouseMove = (event: MouseEvent) => {
      const isLocked = Boolean(document.pointerLockElement);
      const isDragging =
        isMouseDownRef.current || (event.buttons & 1) === 1 || (event.buttons & 2) === 2;

      // Don't rotate camera if actively dragging a 3D gizmo
      const isDraggingGizmo = useStudioStore.getState().isDraggingGizmo;
      if (isDraggingGizmo) return;

      if (isLocked) {
        addLookDelta(-event.movementX * MOUSE_SENSITIVITY, -event.movementY * MOUSE_SENSITIVITY);
      } else if (isDragging) {
        let dx = event.movementX;
        let dy = event.movementY;

        // Fallback for browsers or events where movementX/Y is 0 or undefined
        if (dx === undefined || (dx === 0 && dy === 0)) {
          dx = event.clientX - lastMousePosRef.current.x;
          dy = event.clientY - lastMousePosRef.current.y;
        }

        lastMousePosRef.current = { x: event.clientX, y: event.clientY };

        if (Math.abs(dx) < 150 && Math.abs(dy) < 150 && (dx !== 0 || dy !== 0)) {
          addLookDelta(-dx * MOUSE_SENSITIVITY, -dy * MOUSE_SENSITIVITY);
        }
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

    // Touch support for touchpads / mobile
    let touchStartX = 0;
    let touchStartY = 0;
    let isTouching = false;

    const handleTouchStart = (event: TouchEvent) => {
      const container = canvasContainerRef.current;
      if (!container || !container.contains(event.target as Node)) return;
      const touch = event.touches[0];
      if (event.touches.length === 1 && touch) {
        isTouching = true;
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
      }
    };

    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!isTouching || event.touches.length !== 1 || !touch) return;
      const dx = touch.clientX - touchStartX;
      const dy = touch.clientY - touchStartY;
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;

      if (Math.abs(dx) < 150 && Math.abs(dy) < 150) {
        addLookDelta(-dx * MOUSE_SENSITIVITY * 1.5, -dy * MOUSE_SENSITIVITY * 1.5);
      }
    };

    const handleTouchEnd = () => {
      isTouching = false;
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
      isMouseDownRef.current = false;
      isTouching = false;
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
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      window.removeEventListener('blur', handleBlur);
      resetEngineInput();
    };
  }, [canvasContainerRef, setPointerLocked, toggleCameraMode, adjustCameraDistance]);
}
