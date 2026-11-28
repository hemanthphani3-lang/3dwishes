import { useRef, useState, useEffect } from 'react';
import { ArrowUp, Eye, Hand, MessageSquare, Mic, MicOff, Sparkles } from 'lucide-react';
import {
  addLookDelta,
  queueInteract,
  queueJump,
  setMoveAxis,
} from '../engine/input/inputState';
import { useEngineStore } from '../../stores/useEngineStore';

const TOUCH_LOOK_SENSITIVITY = 0.005;
const JOYSTICK_RADIUS_PX = 48;

export interface TouchControlsOverlayProps {
  forceVisible?: boolean;
  onInteract?: () => void;
  isChatOpen?: boolean;
  onToggleChat?: () => void;
  isVoiceActive?: boolean;
  isVoiceMuted?: boolean;
  isSpeaking?: boolean;
  onToggleVoice?: () => void;
  onOpenAvatarModal?: () => void;
}

/**
 * Mobile Touch Controls & Ergonomic Overlay.
 * Implements dual-zone touch interaction:
 *  - Left Thumb: 360-degree virtual translation joystick
 *  - Right Thumb: Drag-to-look touch surface
 *  - Floating Contextual Interaction FAB when near exhibits
 *  - Mobile Quick-Action Bar (Jump, Camera, Voice, Chat, Persona)
 */
export function TouchControlsOverlay({
  forceVisible = false,
  onInteract,
  isChatOpen = false,
  onToggleChat,
  isVoiceActive = false,
  isVoiceMuted = false,
  isSpeaking = false,
  onToggleVoice,
  onOpenAvatarModal,
}: TouchControlsOverlayProps) {
  const isTouchDevice = useEngineStore((s) => s.isTouchDevice);
  const focusedInteractable = useEngineStore((s) => s.focusedInteractable);
  const toggleCameraMode = useEngineStore((s) => s.toggleCameraMode);
  const cameraMode = useEngineStore((s) => s.cameraMode);

  // Detect small screens as touch fallback
  const [isMobileScreen, setIsMobileScreen] = useState(false);

  useEffect(() => {
    const checkScreen = () => {
      setIsMobileScreen(window.innerWidth <= 768);
    };
    checkScreen();
    window.addEventListener('resize', checkScreen);
    return () => window.removeEventListener('resize', checkScreen);
  }, []);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isJoystickActive, setIsJoystickActive] = useState(false);

  const joystickPointerId = useRef<number | null>(null);
  const joystickCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const shouldRender = forceVisible || isTouchDevice || isMobileScreen;
  if (!shouldRender) return null;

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
    setIsJoystickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    setMoveAxis(0, 0);
  };

  const handleInteract = () => {
    if (onInteract) {
      onInteract();
    } else {
      queueInteract();
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 select-none overflow-hidden touch-none"
      aria-label="Mobile Touch Controls"
      role="application"
    >
      {/* Right-half Touch Camera Look Surface */}
      <div
        data-testid="touch-look-surface"
        className="pointer-events-auto absolute top-20 right-0 bottom-24 left-1/2 touch-none"
        onPointerDown={(e) => {
          if (lookPointerId.current !== null) return;
          lookPointerId.current = e.pointerId;
          lastLookPos.current = { x: e.clientX, y: e.clientY };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture failures
          }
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

      {/* Left Virtual Thumbstick */}
      <div
        data-testid="touch-joystick"
        role="button"
        aria-label="Movement joystick"
        tabIndex={0}
        className={`pointer-events-auto absolute bottom-4 sm:bottom-6 left-4 sm:left-6 h-28 w-28 sm:h-32 sm:w-32 rounded-full border backdrop-blur-md flex items-center justify-center touch-none transition-colors shadow-2xl ${
          isJoystickActive
            ? 'bg-neutral-900/60 border-terracotta-500/80 ring-2 ring-terracotta-500/30'
            : 'bg-neutral-900/40 border-white/20'
        }`}
        onPointerDown={(e) => {
          if (joystickPointerId.current !== null) return;
          joystickPointerId.current = e.pointerId;
          setIsJoystickActive(true);
          const rect = e.currentTarget.getBoundingClientRect();
          joystickCenter.current = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture error
          }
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
        {/* Joystick Base Guide */}
        <div className="absolute inset-4 rounded-full border border-dashed border-white/20 pointer-events-none" />

        {/* Joystick Knob */}
        <div
          data-testid="touch-joystick-knob"
          className="h-12 w-12 rounded-full bg-gradient-to-tr from-ivory-100 to-white border border-neutral-300 shadow-xl transition-transform duration-75 flex items-center justify-center"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        >
          <div className="w-4 h-4 rounded-full bg-neutral-400/50" />
        </div>
      </div>

      {/* Floating Contextual Interaction FAB (Shown when near an exhibit) */}
      {focusedInteractable && (
        <div className="pointer-events-auto absolute bottom-20 sm:bottom-24 right-4 sm:right-6 z-40 animate-bounce-subtle">
          <button
            type="button"
            data-testid="touch-inspect-fab"
            onClick={handleInteract}
            className="flex items-center gap-2.5 px-4 py-2.5 sm:px-5 sm:py-3 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs sm:text-sm shadow-2xl border-2 border-white/30 active:scale-95 transition-all"
            aria-label={`Inspect ${focusedInteractable.label}`}
          >
            <Hand className="h-4 w-4 sm:h-5 sm:w-5 text-amber-300 animate-pulse" aria-hidden="true" />
            <span>Inspect {focusedInteractable.label}</span>
          </button>
        </div>
      )}

      {/* Right Bottom Mobile Controls Array */}
      <div className="pointer-events-auto absolute bottom-4 sm:bottom-6 right-4 sm:right-6 flex items-center gap-2.5 sm:gap-3">
        {/* Jump Button */}
        <button
          type="button"
          data-testid="touch-jump-btn"
          onPointerDown={(e) => {
            e.preventDefault();
            queueJump();
          }}
          onClick={() => queueJump()}
          aria-label="Jump"
          className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-white/90 hover:bg-white text-neutral-900 border border-neutral-300 flex items-center justify-center shadow-xl active:scale-90 transition-transform"
        >
          <ArrowUp className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
        </button>

        {/* Camera Perspective Switch */}
        <button
          type="button"
          data-testid="touch-camera-btn"
          onClick={toggleCameraMode}
          aria-label={`Switch camera mode (current: ${cameraMode})`}
          className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-neutral-900/80 hover:bg-neutral-900 text-white border border-white/20 flex items-center justify-center shadow-lg active:scale-90 transition-transform"
        >
          <Eye className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Mobile Floating Quick Action Bar (Top Right Horizontal / Vertical Pill Bar) */}
      <div className="pointer-events-auto absolute top-3 sm:top-4 right-3 sm:right-4 flex flex-row gap-2 z-40">
        {/* Mobile Avatar Customizer Button */}
        {onOpenAvatarModal && (
          <button
            type="button"
            data-testid="touch-avatar-btn"
            onClick={onOpenAvatarModal}
            aria-label="Customize avatar"
            className="h-10 w-10 rounded-full bg-white/95 text-neutral-800 border border-ivory-300 flex items-center justify-center shadow-md active:scale-90 transition-transform"
            title="Persona"
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
          </button>
        )}

        {/* Mobile Voice Mute/Join Button */}
        {onToggleVoice && (
          <button
            type="button"
            data-testid="touch-voice-btn"
            onClick={onToggleVoice}
            aria-label={isVoiceActive ? (isVoiceMuted ? 'Unmute microphone' : 'Mute microphone') : 'Join voice chat'}
            className={`h-10 w-10 rounded-full flex items-center justify-center shadow-md active:scale-90 transition-transform ${
              isVoiceActive
                ? isVoiceMuted
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : 'bg-emerald-500 text-white border border-emerald-400'
                : 'bg-white/95 text-neutral-600 border border-ivory-300'
            }`}
          >
            {isVoiceActive ? (
              isVoiceMuted ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className={`h-4 w-4 ${isSpeaking ? 'animate-bounce' : ''}`} />
              )
            ) : (
              <MicOff className="h-4 w-4 text-neutral-400" />
            )}
          </button>
        )}

        {/* Mobile Chat Drawer Toggle */}
        {onToggleChat && (
          <button
            type="button"
            data-testid="touch-chat-btn"
            onClick={onToggleChat}
            aria-label={isChatOpen ? 'Close chat' : 'Open chat'}
            className={`h-10 w-10 rounded-full flex items-center justify-center shadow-md active:scale-90 transition-transform ${
              isChatOpen
                ? 'bg-terracotta-600 text-white border border-terracotta-700'
                : 'bg-white/95 text-neutral-800 border border-ivory-300'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
