import type { AvatarConfig } from '@experience-platform/shared-types';
import type { Coordinate3D } from '@experience-platform/multiplayer-protocol';

/**
 * Authoritative Player State
 * Synchronized across all clients in the experience room
 */
export interface PlayerState {
  sessionId: string;
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  position: Coordinate3D;
  rotation: Coordinate3D;
  animationState: 'idle' | 'walking' | 'running' | 'inspecting';
  isInspecting: boolean;
  isSpeaking: boolean;
  currentExhibitId: string | null;
  lastUpdated: number;
  joinedAt: number;
  hasMoved: boolean;
}

export function createDefaultPlayerState(
  sessionId: string,
  userId: string,
  displayName: string,
  avatarConfig: AvatarConfig,
  spawnPosition: Coordinate3D = [0, 0, 5],
  spawnRotation: Coordinate3D = [0, 0, 0]
): PlayerState {
  const now = Date.now();
  return {
    sessionId,
    userId,
    displayName,
    avatarConfig,
    position: spawnPosition,
    rotation: spawnRotation,
    animationState: 'idle',
    isInspecting: false,
    isSpeaking: false,
    currentExhibitId: null,
    lastUpdated: now,
    joinedAt: now,
    hasMoved: false,
  };
}
