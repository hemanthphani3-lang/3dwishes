import {
  type MoveInputPayload,
  type PlayerStateDTO,
  type Coordinate3D,
  validatePlayerVelocity,
  MultiplayerMessageType,
} from '@experience-platform/multiplayer-protocol';
import type { AvatarConfig } from '@experience-platform/shared-types';

/**
 * Colyseus Multiplayer Room Contract & State Management
 * Encapsulates room lifecycle, player state sync, and authoritative validation
 */

export interface ExperienceRoomOptions {
  experienceId: string;
  publishedVersionId: string;
  maxVisitors: number;
}

export class ExperienceRoomSession {
  public experienceId: string;
  public publishedVersionId: string;
  public maxVisitors: number;
  public players = new Map<string, PlayerStateDTO>();

  constructor(options: ExperienceRoomOptions) {
    this.experienceId = options.experienceId;
    this.publishedVersionId = options.publishedVersionId;
    this.maxVisitors = options.maxVisitors;
  }

  public onJoin(
    sessionId: string,
    userId: string,
    displayName: string,
    avatarConfig: AvatarConfig,
    spawnPosition: Coordinate3D = [0, 0, 5]
  ): { success: boolean; error?: string } {
    if (this.players.size >= this.maxVisitors) {
      return { success: false, error: 'ROOM_CAPACITY_EXCEEDED' };
    }

    this.players.set(sessionId, {
      sessionId,
      userId,
      displayName,
      avatarConfig,
      position: spawnPosition,
      rotation: [0, 0, 0],
      animationState: 'idle',
      lastUpdated: Date.now(),
    });

    return { success: true };
  }

  public onLeave(sessionId: string): void {
    this.players.delete(sessionId);
  }

  public onPlayerMove(
    sessionId: string,
    moveInput: MoveInputPayload
  ): { valid: boolean; state?: PlayerStateDTO } {
    const player = this.players.get(sessionId);
    if (!player) return { valid: false };

    const now = Date.now();
    // Delta with minimum frame threshold (100ms) to accommodate instantaneous bursts and network jitter
    const rawDelta = (moveInput.timestamp && moveInput.timestamp > player.lastUpdated)
      ? (moveInput.timestamp - player.lastUpdated) / 1000
      : (now - player.lastUpdated) / 1000;
    const timeDeltaSeconds = Math.max(0.1, Math.min(rawDelta, 5.0));

    // Validate movement velocity (prevent teleportation or speed hacks)
    const isSpeedValid = validatePlayerVelocity(
      player.position,
      moveInput.position,
      timeDeltaSeconds,
      12.0
    );

    if (!isSpeedValid) {
      return { valid: false };
    }

    player.position = moveInput.position;
    player.rotation = moveInput.rotation;
    player.animationState = moveInput.animationState;
    player.lastUpdated = now;

    return { valid: true, state: player };
  }

  public getPlayerCount(): number {
    return this.players.size;
  }
}

export function createMultiplayerServerConfig() {
  return {
    port: Number(process.env.MULTIPLAYER_PORT) || 2567,
    messageTypes: MultiplayerMessageType,
  };
}

export * from './rooms/ExperienceRoom';
export * from './rooms/schema/PlayerState';
export * from './rooms/schema/ExperienceRoomState';
export * from './services/roomAuthService';
