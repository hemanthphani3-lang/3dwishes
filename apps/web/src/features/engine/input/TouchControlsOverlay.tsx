import { useRef, useState } from 'react';
import { ArrowUp, Eye, Hand } from 'lucide-react';
import { addLookDelta, queueInteract, queueJump, setMoveAxis } from './inputState';
import { useEngineStore } from '../../../stores/useEngineStore';

const TOUCH_LOOK_SENSITIVITY = 0.005;
const JOYSTICK_RADIUS_PX = 44;

export function TouchControlsOverlay() {
  const isTouchDevice = useEngineStore((s) => s.isTouchDevice);
  const focusedInteractable = useEngineStore((s) => s.focusedInteractable);
  const toggleCameraMode = useEngineStore((s) => s.toggleCameraMode);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joystickPointerId = useRef<number | null>(null);
  const joystickCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  if (!isTouchDevice) return null;

  const updateJoystick = (clientX: number, clientY: number) => {
    const dx = clientX - joystickCenter.current.x;
    const dy = clientY - joystickCenter.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, JOYSTICK_RADIUS_PX);
    const angle = Math.atan2(dy, dx);

    const clampedX = Math.cos(angle) * clampedDist;
    const clampedY = Math.sin(angle) * clampedDist;

    setKnobOffset({ x: clampedX, y: clampedY });
    // Screen Y down = negative forward moveY
    setMoveAxis(clampedX / JOYSTICK_RADIUS_PX, -clampedY / JOYSTICK_RADIUS_PX);
  };

  const resetJoystick = () => {
    joystickPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setMoveAxis(0, 0);
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 select-none"
      aria-label="Mobile touch controls"
    >
      {/* Right-half touch camera look zone */}
      <div
        data-testid="touch-look-surface"
        className="pointer-events-auto absolute top-20 right-0 bottom-0 left-1/2 touch-none"
        onPointerDown={(e) => {
          if (lookPointerId.current !== null) return;
          lookPointerId.current = e.pointerId;
          lastLookPos.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (lookPointerId.current !== e.pointerId) return;
          const dx = e.clientX - lastLookPos.current.x;
          const dy = e.clientY - lastLookPos.current.y;
          lastLookPos.current = { x: e.clientX, y: e.clientY };
          addLookDelta(-dx * TOUCH_LOOK_SENSITIVITY, -dy * TOUCH_LOOK_SENSITIVITY);
        }}
        onPointerUp={(e) => {
          if (lookPointerId.current === e.pointerId) {
            lookPointerId.current = null;
          }
        }}
        onPointerCancel={() => {
          lookPointerId.current = null;
        }}
      />

      {/* Left virtual thumbstick */}
      <div
        data-testid="touch-joystick"
        role="application"
        aria-label="Movement joystick"
        className="pointer-events-auto absolute bottom-8 left-6 h-28 w-28 rounded-full bg-charcoal-950/35 border border-ivory-200/40 backdrop-blur-sm flex items-center justify-center touch-none"
        onPointerDown={(e) => {
          if (joystickPointerId.current !== null) return;
          joystickPointerId.current = e.pointerId;
          const rect = e.currentTarget.getBoundingClientRect();
          joystickCenter.current = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
          updateJoystick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joystickPointerId.current !== e.pointerId) return;
          updateJoystick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (joystickPointerId.current === e.pointerId) {
            resetJoystick();
          }
        }}
        onPointerCancel={resetJoystick}
      >
        <div
          className="h-11 w-11 rounded-full bg-ivory-50/90 border border-charcoal-900/20 shadow-medium transition-transform duration-75"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right action buttons */}
      <div className="pointer-events-auto absolute bottom-8 right-6 flex flex-col items-end gap-3">
        {focusedInteractable && (
          <button
            type="button"
            onClick={() => queueInteract()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-accent-bronze text-white text-xs font-semibold shadow-elevated border border-white/20 active:scale-95 transition-transform"
          >
            <Hand className="h-4 w-4" aria-hidden="true" />
            <span>Inspect {focusedInteractable.label}</span>
          </button>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleCameraMode}
            aria-label="Switch camera view"
            className="h-12 w-12 rounded-full bg-charcoal-900/80 text-ivory-50 border border-ivory-200/30 flex items-center justify-center shadow-medium active:scale-95"
          >
            <Eye className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => queueJump()}
            aria-label="Jump"
            className="h-14 w-14 rounded-full bg-ivory-50/90 text-charcoal-900 border border-ivory-400 flex items-center justify-center shadow-medium active:scale-95"
          >
            <ArrowUp className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
