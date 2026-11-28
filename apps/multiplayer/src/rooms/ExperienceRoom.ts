import {
  MultiplayerMessageType,
  validatePlayerVelocity,
  type MoveInputPayload,
  type SendChatPayload,
  type InteractPayload,
  type Coordinate3D,
  type PlayerStateDTO,
  type RoomInitDTO,
  type ChatMessageBroadcastDTO,
  type InteractionBroadcastDTO,
} from '@experience-platform/multiplayer-protocol';
import type { AvatarConfig } from '@experience-platform/shared-types';
import { createDefaultPlayerState } from './schema/PlayerState';
import { type ExperienceRoomState, createExperienceRoomState } from './schema/ExperienceRoomState';

export interface RoomClientConnection {
  sessionId: string;
  send: (message: string) => void;
  close: (code?: number, reason?: string) => void;
}

export interface ExperienceRoomOptions {
  experienceId: string;
  publishedVersionId?: string;
  maxVisitors?: number;
  voiceEnabled?: boolean;
}

/**
 * Authoritative Experience Room
 * Manages player states, movement validation, 20Hz sync, chat, and presence
 */
export class ExperienceRoom {
  public readonly id: string;
  public state: ExperienceRoomState;
  private clients = new Map<string, RoomClientConnection>();
  private disconnectTimers = new Map<string, NodeJS.Timeout>();

  // Museum boundary coordinates to prevent out-of-bounds exploration
  private bounds = {
    minX: -30,
    maxX: 30,
    minY: -2,
    maxY: 12,
    minZ: -30,
    maxZ: 30,
  };

  constructor(options: ExperienceRoomOptions) {
    this.id = options.experienceId;
    this.state = createExperienceRoomState(
      options.experienceId,
      options.publishedVersionId || 'v1',
      options.maxVisitors ?? 10,
      options.voiceEnabled ?? true
    );
  }

  public getPlayerCount(): number {
    return this.state.players.size;
  }

  public getConnectedClientCount(): number {
    return this.clients.size;
  }

  /**
   * Client joins the room
   */
  public handleJoin(
    client: RoomClientConnection,
    userId: string,
    displayName: string,
    avatarConfig: AvatarConfig,
    spawnPosition: Coordinate3D = [0, 0, 5],
    spawnRotation: Coordinate3D = [0, 0, 0]
  ): { success: boolean; error?: string } {
    // Cancel pending disconnect timer if player is reconnecting
    const existingTimer = this.disconnectTimers.get(userId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      this.disconnectTimers.delete(userId);
    }

    // Clean up any truly disconnected stale sessions
    for (const [existingSessionId] of this.state.players.entries()) {
      if (!this.clients.has(existingSessionId) && existingSessionId !== client.sessionId) {
        this.state.players.delete(existingSessionId);
      }
    }

    // Check capacity
    if (this.state.players.size >= this.state.maxVisitors && !this.state.players.has(client.sessionId)) {
      client.send(
        JSON.stringify({
          type: MultiplayerMessageType.ERROR,
          payload: {
            code: 'ROOM_CAPACITY_EXCEEDED',
            message: `This museum gallery has reached its maximum capacity of ${this.state.maxVisitors} visitors.`,
          },
        })
      );
      return { success: false, error: 'ROOM_CAPACITY_EXCEEDED' };
    }

    this.clients.set(client.sessionId, client);

    const existingCount = this.state.players.size;
    const xOffset = existingCount === 0 ? 0 : (existingCount % 2 === 1 ? 1.4 : -1.4) * Math.ceil(existingCount / 2);
    const effectiveSpawn: Coordinate3D = [
      spawnPosition[0] + (Math.abs(xOffset) <= 3.5 ? xOffset : 0),
      spawnPosition[1],
      spawnPosition[2],
    ];

    const playerState = createDefaultPlayerState(
      client.sessionId,
      userId,
      displayName,
      avatarConfig,
      effectiveSpawn,
      spawnRotation
    );

    this.state.players.set(client.sessionId, playerState);

    // 1. Send initial room state to newly connected client
    const playersMap: Record<string, PlayerStateDTO> = {};
    for (const [sId, p] of this.state.players.entries()) {
      playersMap[sId] = {
        sessionId: p.sessionId,
        userId: p.userId,
        displayName: p.displayName,
        avatarConfig: p.avatarConfig,
        position: p.position,
        rotation: p.rotation,
        animationState: p.animationState,
        isSpeaking: p.isSpeaking,
        lastUpdated: p.lastUpdated,
      };
    }

    const initDto: RoomInitDTO = {
      experienceId: this.state.experienceId,
      publishedVersionId: this.state.publishedVersionId,
      maxVisitors: this.state.maxVisitors,
      voiceEnabled: this.state.voiceEnabled,
      yourSessionId: client.sessionId,
      players: playersMap,
    };

    client.send(
      JSON.stringify({
        type: MultiplayerMessageType.ROOM_INIT,
        payload: initDto,
      })
    );

    // 2. Broadcast join event to all other clients
    this.broadcast(
      JSON.stringify({
        type: MultiplayerMessageType.PLAYER_JOINED,
        payload: playersMap[client.sessionId],
      }),
      client.sessionId
    );

    return { success: true };
  }

  /**
   * Client sends movement input
   */
  public handleMove(client: RoomClientConnection, payload: MoveInputPayload): boolean {
    const player = this.state.players.get(client.sessionId);
    if (!player) return false;

    // Check physical boundaries
    const [x, y, z] = payload.position;
    if (
      x < this.bounds.minX ||
      x > this.bounds.maxX ||
      y < this.bounds.minY ||
      y > this.bounds.maxY ||
      z < this.bounds.minZ ||
      z > this.bounds.maxZ
    ) {
      return false;
    }

    const now = Date.now();
    const rawDelta =
      payload.timestamp && payload.timestamp > player.lastUpdated
        ? (payload.timestamp - player.lastUpdated) / 1000
        : (now - player.lastUpdated) / 1000;
    const timeDeltaSeconds = Math.max(0.05, Math.min(rawDelta, 5.0));

    const isFirstMove = !player.hasMoved;
    const isGracePeriod = (now - player.joinedAt) < 3000;
    const isTeleport = Boolean(payload.teleport);

    if (!isFirstMove && !isGracePeriod && !isTeleport) {
      // Validate authoritative movement speed (<= 14.0 units/sec with network jitter buffer)
      const isSpeedValid = validatePlayerVelocity(
        player.position,
        payload.position,
        timeDeltaSeconds,
        14.0
      );

      if (!isSpeedValid) {
        player.lastUpdated = now;
        return false;
      }
    }

    player.hasMoved = true;
    player.position = payload.position;
    player.rotation = payload.rotation;
    player.animationState = payload.animationState;
    player.lastUpdated = now;

    // Broadcast updated movement to all other clients in the room
    const updatePayload: PlayerStateDTO = {
      sessionId: player.sessionId,
      userId: player.userId,
      displayName: player.displayName,
      avatarConfig: player.avatarConfig,
      position: player.position,
      rotation: player.rotation,
      animationState: player.animationState,
      isSpeaking: player.isSpeaking,
      lastUpdated: player.lastUpdated,
    };

    this.broadcast(
      JSON.stringify({
        type: MultiplayerMessageType.PLAYER_UPDATE,
        payload: updatePayload,
      }),
      client.sessionId
    );

    return true;
  }

  /**
   * Client sends chat message
   */
  public handleChat(client: RoomClientConnection, payload: SendChatPayload): void {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    const message: ChatMessageBroadcastDTO = {
      id: `chat_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      senderId: player.userId,
      senderDisplayName: player.displayName,
      content: payload.content.trim(),
      timestamp: Date.now(),
    };

    // Store in recent chat history (capped at 50 messages)
    this.state.recentChats.push(message);
    if (this.state.recentChats.length > 50) {
      this.state.recentChats.shift();
    }

    // Broadcast to all clients including sender
    this.broadcast(
      JSON.stringify({
        type: MultiplayerMessageType.CHAT_MESSAGE,
        payload: message,
      })
    );
  }

  /**
   * Client interacts with 3D exhibit
   */
  public handleInteract(client: RoomClientConnection, payload: InteractPayload): void {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    if (payload.action === 'inspect') {
      player.isInspecting = true;
      player.currentExhibitId = payload.objectId;
    } else {
      player.isInspecting = false;
      player.currentExhibitId = null;
    }

    const broadcastPayload: InteractionBroadcastDTO = {
      objectId: payload.objectId,
      userId: player.userId,
      action: payload.action,
      timestamp: Date.now(),
    };

    this.broadcast(
      JSON.stringify({
        type: MultiplayerMessageType.INTERACTION_BROADCAST,
        payload: broadcastPayload,
      }),
      client.sessionId
    );
  }

  /**
   * Client updates their avatar configuration
   */
  public handleUpdateAvatar(client: RoomClientConnection, avatarConfig: AvatarConfig): void {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    player.avatarConfig = {
      ...player.avatarConfig,
      ...avatarConfig,
    };
    player.lastUpdated = Date.now();

    const updatePayload: PlayerStateDTO = {
      sessionId: player.sessionId,
      userId: player.userId,
      displayName: player.displayName,
      avatarConfig: player.avatarConfig,
      position: player.position,
      rotation: player.rotation,
      animationState: player.animationState,
      isSpeaking: player.isSpeaking,
      lastUpdated: player.lastUpdated,
    };

    this.broadcast(
      JSON.stringify({
        type: MultiplayerMessageType.PLAYER_UPDATE,
        payload: updatePayload,
      })
    );
  }

  /**
   * Client updates their proximity voice speaking state
   */
  public handleVoiceState(client: RoomClientConnection, isSpeaking: boolean): void {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    player.isSpeaking = isSpeaking;
    player.lastUpdated = Date.now();

    const updatePayload: PlayerStateDTO = {
      sessionId: player.sessionId,
      userId: player.userId,
      displayName: player.displayName,
      avatarConfig: player.avatarConfig,
      position: player.position,
      rotation: player.rotation,
      animationState: player.animationState,
      isSpeaking: player.isSpeaking,
      lastUpdated: player.lastUpdated,
    };

    this.broadcast(
      JSON.stringify({
        type: MultiplayerMessageType.PLAYER_UPDATE,
        payload: updatePayload,
      })
    );
  }

  /**
   * Client disconnects or leaves
   */
  public handleLeave(sessionId: string, graceful = true): void {
    const player = this.state.players.get(sessionId);
    this.clients.delete(sessionId);

    if (!player) return;

    if (graceful) {
      // Immediate clean exit
      this.state.players.delete(sessionId);
      this.broadcast(
        JSON.stringify({
          type: MultiplayerMessageType.PLAYER_LEFT,
          payload: { sessionId, userId: player.userId },
        })
      );
    } else {
      // Unexpected network disconnect: give 20-second reconnection window
      const timer = setTimeout(() => {
        this.state.players.delete(sessionId);
        this.disconnectTimers.delete(player.userId);
        this.broadcast(
          JSON.stringify({
            type: MultiplayerMessageType.PLAYER_LEFT,
            payload: { sessionId, userId: player.userId },
          })
        );
      }, 20000);

      this.disconnectTimers.set(player.userId, timer);
    }
  }

  /**
   * Broadcast message to clients, optionally excluding one session ID
   */
  public broadcast(message: string, excludeSessionId?: string): void {
    for (const [sId, conn] of this.clients.entries()) {
      if (sId !== excludeSessionId) {
        try {
          conn.send(message);
        } catch {
          // Socket write failed, will be pruned on close
        }
      }
    }
  }

  /**
   * Clean up all timers on room disposal
   */
  public dispose(): void {
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();
    this.clients.clear();
    this.state.players.clear();
  }
}
