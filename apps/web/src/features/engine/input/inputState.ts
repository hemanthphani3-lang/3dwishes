/**
 * Zero-allocation mutable input state read inside the 60fps R3F render loop.
 * Decouples continuous keyboard/mouse/touch sampling from React re-renders.
 */

export interface EngineInputState {
  moveX: number;
  moveY: number;
  lookYawDelta: number;
  lookPitchDelta: number;
  sprint: boolean;
  jumpQueued: boolean;
  interactQueued: boolean;
}

export const engineInput: EngineInputState = {
  moveX: 0,
  moveY: 0,
  lookYawDelta: 0,
  lookPitchDelta: 0,
  sprint: false,
  jumpQueued: false,
  interactQueued: false,
};

export function setMoveAxis(x: number, y: number): void {
  const len = Math.hypot(x, y);
  if (len > 1) {
    engineInput.moveX = x / len;
    engineInput.moveY = y / len;
  } else {
    engineInput.moveX = x;
    engineInput.moveY = y;
  }
}

export function addLookDelta(yawDelta: number, pitchDelta: number): void {
  engineInput.lookYawDelta += yawDelta;
  engineInput.lookPitchDelta += pitchDelta;
}

export function consumeLookDelta(): { yaw: number; pitch: number } {
  const yaw = engineInput.lookYawDelta;
  const pitch = engineInput.lookPitchDelta;
  engineInput.lookYawDelta = 0;
  engineInput.lookPitchDelta = 0;
  return { yaw, pitch };
}

export function queueJump(): void {
  engineInput.jumpQueued = true;
}

export function consumeJump(): boolean {
  const queued = engineInput.jumpQueued;
  engineInput.jumpQueued = false;
  return queued;
}

export function queueInteract(): void {
  engineInput.interactQueued = true;
}

export function consumeInteract(): boolean {
  const queued = engineInput.interactQueued;
  engineInput.interactQueued = false;
  return queued;
}

export function resetEngineInput(): void {
  engineInput.moveX = 0;
  engineInput.moveY = 0;
  engineInput.lookYawDelta = 0;
  engineInput.lookPitchDelta = 0;
  engineInput.sprint = false;
  engineInput.jumpQueued = false;
  engineInput.interactQueued = false;
}
