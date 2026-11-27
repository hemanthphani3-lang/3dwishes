import type { PlayerState } from './PlayerState';
import type { ChatMessageBroadcastDTO } from '@experience-platform/multiplayer-protocol';

/**
 * Authoritative Room State
 * Holds active visitors, scene metadata, and message history
 */
export interface ExperienceRoomState {
  experienceId: string;
  publishedVersionId: string;
  maxVisitors: number;
  voiceEnabled: boolean;
  createdAt: number;
  players: Map<string, PlayerState>;
  recentChats: ChatMessageBroadcastDTO[];
}

export function createExperienceRoomState(
  experienceId: string,
  publishedVersionId: string,
  maxVisitors = 10,
  voiceEnabled = true
): ExperienceRoomState {
  return {
    experienceId,
    publishedVersionId,
    maxVisitors,
    voiceEnabled,
    createdAt: Date.now(),
    players: new Map<string, PlayerState>(),
    recentChats: [],
  };
}
