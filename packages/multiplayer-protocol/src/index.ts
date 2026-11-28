import { z } from 'zod';
import type { AvatarConfig } from '@experience-platform/shared-types';

/**
 * Multiplayer Message Types and Protocol Definitions
 * Authoritative synchronization contracts between client and Colyseus room
 */

export enum MultiplayerMessageType {
  // Client -> Server
  JOIN_AUTH = 'join_auth',
  MOVE_INPUT = 'move_input',
  SEND_CHAT = 'send_chat',
  INTERACT = 'interact',
  UPDATE_AVATAR = 'update_avatar',
  VOICE_STATE = 'voice_state',
  PING = 'ping',

  // Server -> Client
  ROOM_INIT = 'room_init',
  PLAYER_JOINED = 'player_joined',
  PLAYER_LEFT = 'player_left',
  PLAYER_UPDATE = 'player_update',
  CHAT_MESSAGE = 'chat_message',
  INTERACTION_BROADCAST = 'interaction_broadcast',
  PONG = 'pong',
  ERROR = 'error',
}

// Coordinate and Movement Schemas
export const Coordinate3DSchema = z.tuple([z.number(), z.number(), z.number()]);
export type Coordinate3D = z.infer<typeof Coordinate3DSchema>;

export const MoveInputPayloadSchema = z.object({
  position: Coordinate3DSchema,
  rotation: Coordinate3DSchema,
  animationState: z.enum(['idle', 'walking', 'running', 'inspecting']).default('idle'),
  timestamp: z.number().int().positive(),
  teleport: z.boolean().optional(),
});
export type MoveInputPayload = z.infer<typeof MoveInputPayloadSchema>;

export const SendChatPayloadSchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(1000, 'Message cannot exceed 1000 characters'),
});
export type SendChatPayload = z.infer<typeof SendChatPayloadSchema>;

export const InteractPayloadSchema = z.object({
  objectId: z.string().min(1),
  action: z.enum(['inspect', 'play_audio', 'stop_audio', 'touch']),
});
export type InteractPayload = z.infer<typeof InteractPayloadSchema>;

export const JoinAuthPayloadSchema = z.object({
  experienceId: z.string().min(1),
  invitationCode: z.string().min(6).max(32).optional(),
  authToken: z.string().min(10).optional(),
  guestName: z.string().optional(),
  avatarConfig: z.record(z.any()).optional(),
  spawnPosition: Coordinate3DSchema.optional(),
  spawnRotation: Coordinate3DSchema.optional(),
});
export type JoinAuthPayload = z.infer<typeof JoinAuthPayloadSchema>;

export const UpdateAvatarPayloadSchema = z.object({
  avatarConfig: z.record(z.any()),
});
export type UpdateAvatarPayload = {
  avatarConfig: AvatarConfig;
};

export const VoiceStatePayloadSchema = z.object({
  isSpeaking: z.boolean(),
});
export type VoiceStatePayload = z.infer<typeof VoiceStatePayloadSchema>;

// Server DTOs
export interface PlayerStateDTO {
  sessionId: string;
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  position: Coordinate3D;
  rotation: Coordinate3D;
  animationState: string;
  isSpeaking?: boolean;
  lastUpdated: number;
}

export interface RoomInitDTO {
  experienceId: string;
  publishedVersionId: string;
  maxVisitors: number;
  voiceEnabled: boolean;
  yourSessionId?: string;
  players: Record<string, PlayerStateDTO>;
}

export interface ChatMessageBroadcastDTO {
  id: string;
  senderId: string;
  senderDisplayName: string;
  content: string;
  timestamp: number;
}

export interface InteractionBroadcastDTO {
  objectId: string;
  userId: string;
  action: string;
  timestamp: number;
}

export interface RoomErrorDTO {
  code: string;
  message: string;
}

/**
 * Server-side movement velocity validator to prevent speed hacking or teleportation
 */
export function validatePlayerVelocity(
  currentPos: Coordinate3D,
  newPos: Coordinate3D,
  timeDeltaSeconds: number,
  maxSpeedUnitsPerSecond = 12.0
): boolean {
  if (timeDeltaSeconds <= 0) return false;
  const dx = newPos[0] - currentPos[0];
  const dy = newPos[1] - currentPos[1];
  const dz = newPos[2] - currentPos[2];
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const velocity = distance / timeDeltaSeconds;
  return velocity <= maxSpeedUnitsPerSecond;
}
