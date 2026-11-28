import http from 'node:http';
import {
  MultiplayerMessageType,
  type MoveInputPayload,
  type SendChatPayload,
  type InteractPayload,
  type JoinAuthPayload,
} from '@experience-platform/multiplayer-protocol';
import { ExperienceRoom, type RoomClientConnection } from './rooms/ExperienceRoom';
import { RoomAuthService } from './services/roomAuthService';

interface WebSocketData {
  sessionId: string;
  experienceId: string;
  room?: ExperienceRoom;
}

const PORT = Number(process.env.MULTIPLAYER_PORT) || 2567;
const activeRooms = new Map<string, ExperienceRoom>();

/**
 * Fetch authoritative experience configuration from API service if bound
 */
async function syncExperienceConfigFromApi(experienceId: string, room: ExperienceRoom) {
  if (!process.env.API_URL) return;
  try {
    const targetUrl = new URL(`/api/v1/experiences/${experienceId}/public`, process.env.API_URL);
    const res: any = await fetch(targetUrl);
    if (res.ok) {
      const payload = (await res.json()) as any;
      if (payload?.data) {
        if (typeof payload.data.max_visitors === 'number') {
          room.state.maxVisitors = payload.data.max_visitors;
        }
        if (typeof payload.data.voice_enabled === 'boolean') {
          room.state.voiceEnabled = payload.data.voice_enabled;
        }
      }
    }
  } catch (err: any) {
    console.warn(`[MultiplayerServer] Could not query bound API service (${process.env.API_URL}):`, err.message);
  }
}

/**
 * Get or provision an authoritative ExperienceRoom
 */
function getOrCreateRoom(experienceId: string, maxVisitors = 20): ExperienceRoom {
  let room = activeRooms.get(experienceId);
  if (!room) {
    room = new ExperienceRoom({
      experienceId,
      maxVisitors,
      voiceEnabled: true,
    });
    activeRooms.set(experienceId, room);
    console.log(`[MultiplayerServer] Created new room for experience: ${experienceId} (capacity: ${maxVisitors})`);
    void syncExperienceConfigFromApi(experienceId, room);
  }
  return room;
}

/**
 * Clean up dormant rooms
 */
function pruneEmptyRoom(experienceId: string) {
  const room = activeRooms.get(experienceId);
  if (room && room.getPlayerCount() === 0 && room.getConnectedClientCount() === 0) {
    room.dispose();
    activeRooms.delete(experienceId);
    console.log(`[MultiplayerServer] Disposed empty room for experience: ${experienceId}`);
  }
}

declare const Bun: {
  serve: <T>(options: any) => any;
};

export let server: any;

if (typeof Bun !== 'undefined') {
  server = Bun.serve<WebSocketData>({
  port: PORT,
  fetch(req: Request, serverInstance: any) {
    const url = new URL(req.url);

    // Health check endpoint
    if (url.pathname === '/health' || url.pathname === '/') {
      return new Response(
        JSON.stringify({
          status: 'ok',
          uptime: process.uptime(),
          activeRooms: activeRooms.size,
          totalPlayers: Array.from(activeRooms.values()).reduce(
            (acc, r) => acc + r.getPlayerCount(),
            0
          ),
        }),
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // WebSocket Room connection upgrade: /room/:experienceId or /experiences/:experienceId
    const roomMatch = url.pathname.match(/\/(?:room|experiences)\/([^/]+)/);
    if (roomMatch) {
      const experienceId = roomMatch[1];
      const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

      const upgraded = serverInstance.upgrade(req, {
        data: {
          sessionId,
          experienceId,
        },
      });

      if (upgraded) return undefined;
    }

    return new Response('Not Found', { status: 404 });
  },

  websocket: {
    open(ws: any) {
      const { sessionId, experienceId } = ws.data;
      const room = getOrCreateRoom(experienceId);
      ws.data.room = room;
      console.log(`[MultiplayerServer] Client connected: ${sessionId} in room ${experienceId}`);
    },

    async message(ws: any, raw: any) {
      const { sessionId, room } = ws.data;
      if (!room) return;

      let msg: { type: MultiplayerMessageType; payload: any };
      try {
        msg = typeof raw === 'string' ? JSON.parse(raw) : JSON.parse(new TextDecoder().decode(raw));
      } catch {
        return;
      }

      const clientConn: RoomClientConnection = {
        sessionId,
        send: (text: string) => ws.send(text),
        close: (code?: number, reason?: string) => ws.close(code, reason),
      };

      switch (msg.type) {
        case MultiplayerMessageType.JOIN_AUTH: {
          const payload = msg.payload as Partial<JoinAuthPayload> & {
            guestName?: string;
            avatarConfig?: any;
          };

          const authRes = await RoomAuthService.authenticateVisitor(
            payload.authToken,
            payload.guestName,
            payload.avatarConfig
          );

          room.handleJoin(
            clientConn,
            authRes.userId,
            authRes.displayName,
            authRes.avatarConfig,
            payload.spawnPosition,
            payload.spawnRotation
          );
          break;
        }

        case MultiplayerMessageType.MOVE_INPUT: {
          const movePayload = msg.payload as MoveInputPayload;
          room.handleMove(clientConn, movePayload);
          break;
        }

        case MultiplayerMessageType.SEND_CHAT: {
          const chatPayload = msg.payload as SendChatPayload;
          room.handleChat(clientConn, chatPayload);
          break;
        }

        case MultiplayerMessageType.INTERACT: {
          const interactPayload = msg.payload as InteractPayload;
          room.handleInteract(clientConn, interactPayload);
          break;
        }

        case MultiplayerMessageType.UPDATE_AVATAR: {
          const avatarPayload = msg.payload as { avatarConfig: any };
          if (avatarPayload?.avatarConfig) {
            room.handleUpdateAvatar(clientConn, avatarPayload.avatarConfig);
          }
          break;
        }

        case MultiplayerMessageType.VOICE_STATE: {
          const voicePayload = msg.payload as { isSpeaking: boolean };
          room.handleVoiceState(clientConn, Boolean(voicePayload?.isSpeaking));
          break;
        }

        case MultiplayerMessageType.PING: {
          ws.send(
            JSON.stringify({
              type: MultiplayerMessageType.PONG,
              payload: { timestamp: Date.now() },
            })
          );
          break;
        }
      }
    },

    close(ws: any) {
      const { sessionId, experienceId, room } = ws.data;
      if (room) {
        room.handleLeave(sessionId, true);
        console.log(`[MultiplayerServer] Client disconnected: ${sessionId} from room ${experienceId}`);

        // Schedule check to prune room if remains empty
        setTimeout(() => pruneEmptyRoom(experienceId), 10000);
      }
    },
  },
});
  console.log(`🚀 Authoritative Multiplayer Room Server (Bun) running on ws://localhost:${PORT}`);
} else {
  // Node.js fallback server for health checks and API bindings
  server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname === '/health' || url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          status: 'ok',
          uptime: process.uptime(),
          activeRooms: activeRooms.size,
          totalPlayers: Array.from(activeRooms.values()).reduce(
            (acc, r) => acc + r.getPlayerCount(),
            0
          ),
        })
      );
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });

  if (!process.env.VERCEL) {
    server.listen(PORT, () => {
      console.log(`🚀 Authoritative Multiplayer Room Server (Node) running on http://localhost:${PORT}`);
    });
  }
}

export default server;

