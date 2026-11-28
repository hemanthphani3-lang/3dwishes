import { useEffect, useRef, useState, useCallback } from 'react';
import {
  MultiplayerMessageType,
  type PlayerStateDTO,
  type RoomInitDTO,
  type ChatMessageBroadcastDTO,
  type InteractionBroadcastDTO,
  type Coordinate3D,
} from '@experience-platform/multiplayer-protocol';
import type { AvatarConfig } from '@experience-platform/shared-types';

export type MultiplayerConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface UseMultiplayerOptions {
  experienceId?: string;
  authToken?: string;
  guestName?: string;
  avatarConfig?: AvatarConfig;
  spawnPosition?: Coordinate3D;
  spawnRotation?: Coordinate3D;
  enabled?: boolean;
}

export function useMultiplayerClient({
  experienceId,
  authToken,
  guestName,
  avatarConfig,
  spawnPosition,
  spawnRotation,
  enabled = true,
}: UseMultiplayerOptions) {
  const [connectionStatus, setConnectionStatus] = useState<MultiplayerConnectionStatus>('disconnected');
  const [localSessionId, setLocalSessionId] = useState<string | null>(null);
  const [activePlayers, setActivePlayers] = useState<Map<string, PlayerStateDTO>>(new Map());
  const [chatMessages, setChatMessages] = useState<ChatMessageBroadcastDTO[]>([]);
  const [lastInteraction, setLastInteraction] = useState<InteractionBroadcastDTO | null>(null);
  const [latencyMs, setLatencyMs] = useState<number>(0);

  const wsRef = useRef<WebSocket | null>(null);
  const localSessionIdRef = useRef<string | null>(null);
  const pingTimestampRef = useRef<number>(0);
  const lastMoveSentRef = useRef<number>(0);
  const lastSentPosRef = useRef<Coordinate3D>([0, 0, 0]);
  const lastSentRotRef = useRef<Coordinate3D>([0, 0, 0]);
  const lastSentAnimStateRef = useRef<string>('idle');
  const reconnectAttemptsRef = useRef<number>(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const authTokenRef = useRef(authToken);
  const guestNameRef = useRef(guestName);
  const avatarConfigRef = useRef(avatarConfig);
  const spawnPositionRef = useRef(spawnPosition);
  const spawnRotationRef = useRef(spawnRotation);

  useEffect(() => {
    authTokenRef.current = authToken;
    guestNameRef.current = guestName;
    avatarConfigRef.current = avatarConfig;
    spawnPositionRef.current = spawnPosition;
    spawnRotationRef.current = spawnRotation;
  });

  // Connect / Reconnect routine
  const connect = useCallback(() => {
    if (!experienceId || !enabled) return;

    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    setConnectionStatus((prev) => (prev === 'connected' ? 'reconnecting' : 'connecting'));

    // Construct WebSocket URL dynamically matching current protocol and host
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const envUrl =
      (import.meta as any).env?.VITE_MULTIPLAYER_URL ||
      (import.meta as any).env?.VITE_MULTIPLAYER_WS_URL;
    let wsUrl: string;
    if (envUrl) {
      wsUrl = `${envUrl.replace(/\/$/, '')}/room/${experienceId}`;
    } else {
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      if (isLocalhost && window.location.port !== '2567') {
        wsUrl = `${wsProtocol}//${window.location.hostname}:2567/room/${experienceId}`;
      } else {
        wsUrl = `${wsProtocol}//${window.location.host}/room/${experienceId}`;
      }
    }

    try {
      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        setConnectionStatus('connected');
        reconnectAttemptsRef.current = 0;

        // Send JOIN_AUTH message immediately upon opening
        socket.send(
          JSON.stringify({
            type: MultiplayerMessageType.JOIN_AUTH,
            payload: {
              experienceId,
              authToken: authTokenRef.current,
              guestName: guestNameRef.current,
              avatarConfig: avatarConfigRef.current,
              spawnPosition: spawnPositionRef.current,
              spawnRotation: spawnRotationRef.current,
            },
          })
        );
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          switch (msg.type) {
            case MultiplayerMessageType.ROOM_INIT: {
              const initData = msg.payload as RoomInitDTO;
              const mySessionId = initData.yourSessionId;
              if (mySessionId) {
                localSessionIdRef.current = mySessionId;
                setLocalSessionId(mySessionId);
              }
              const remoteMap = new Map<string, PlayerStateDTO>();

              for (const [sId, p] of Object.entries(initData.players)) {
                // If server sent yourSessionId, match against it. Otherwise match displayName
                const isLocal = mySessionId ? sId === mySessionId : p.displayName === guestNameRef.current;
                if (isLocal) {
                  if (!mySessionId) {
                    localSessionIdRef.current = sId;
                    setLocalSessionId(sId);
                  }
                } else {
                  remoteMap.set(sId, p);
                }
              }
              setActivePlayers(remoteMap);
              break;
            }

            case MultiplayerMessageType.PLAYER_JOINED: {
              const newPlayer = msg.payload as PlayerStateDTO;
              if (newPlayer.sessionId === localSessionIdRef.current) break;
              setActivePlayers((prev) => {
                const next = new Map(prev);
                next.set(newPlayer.sessionId, newPlayer);
                return next;
              });
              break;
            }

            case MultiplayerMessageType.PLAYER_LEFT: {
              const { sessionId } = msg.payload;
              setActivePlayers((prev) => {
                const next = new Map(prev);
                next.delete(sessionId);
                return next;
              });
              break;
            }

            case MultiplayerMessageType.PLAYER_UPDATE: {
              const updated = msg.payload as PlayerStateDTO;
              if (updated.sessionId === localSessionIdRef.current) break;
              setActivePlayers((prev) => {
                const next = new Map(prev);
                next.set(updated.sessionId, updated);
                return next;
              });
              break;
            }

            case MultiplayerMessageType.CHAT_MESSAGE: {
              const chatMsg = msg.payload as ChatMessageBroadcastDTO;
              setChatMessages((prev) => [...prev.slice(-49), chatMsg]);
              break;
            }

            case MultiplayerMessageType.INTERACTION_BROADCAST: {
              setLastInteraction(msg.payload as InteractionBroadcastDTO);
              break;
            }

            case MultiplayerMessageType.PONG: {
              if (pingTimestampRef.current > 0) {
                setLatencyMs(Date.now() - pingTimestampRef.current);
              }
              break;
            }
          }
        } catch {
          // Ignore malformed packet
        }
      };

      socket.onerror = () => {
        // Socket errors handled in onclose
      };

      socket.onclose = () => {
        setConnectionStatus('disconnected');
        wsRef.current = null;

        // Auto-reconnect with exponential backoff (up to 5 attempts)
        if (enabled && reconnectAttemptsRef.current < 5) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 10000);
          reconnectAttemptsRef.current += 1;
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        }
      };
    } catch {
      setConnectionStatus('error');
    }
  }, [experienceId, enabled]);

  // Reconnect if authToken transitions (e.g. guest signs in or auth settles)
  const prevAuthTokenRef = useRef(authToken);
  useEffect(() => {
    if (prevAuthTokenRef.current !== authToken) {
      prevAuthTokenRef.current = authToken;
      if (
        wsRef.current &&
        (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)
      ) {
        wsRef.current.close();
        wsRef.current = null;
        connect();
      }
    }
  }, [authToken, connect]);

  // Establish connection on mount or experience change
  useEffect(() => {
    connect();

    // 15-second ping heartbeat
    const pingInterval = setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        pingTimestampRef.current = Date.now();
        wsRef.current.send(
          JSON.stringify({
            type: MultiplayerMessageType.PING,
            payload: { timestamp: pingTimestampRef.current },
          })
        );
      }
    }, 15000);

    return () => {
      clearInterval(pingInterval);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  // Send local movement to server (throttled at 20Hz / 50ms)
  const sendMovement = useCallback(
    (
      position: Coordinate3D,
      rotation: Coordinate3D,
      animationState: 'idle' | 'walking' | 'running' = 'idle',
      teleport = false
    ) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

      const now = Date.now();
      if (!teleport && now - lastMoveSentRef.current < 50) {
        // Enforce 20Hz cap unless instant teleport
        return;
      }

      // Check delta to avoid sending redundant stationary updates, but ALWAYS send state changes (e.g. walking -> idle)
      const dx = Math.abs(position[0] - lastSentPosRef.current[0]);
      const dy = Math.abs(position[1] - lastSentPosRef.current[1]);
      const dz = Math.abs(position[2] - lastSentPosRef.current[2]);
      const dry = Math.abs(rotation[1] - lastSentRotRef.current[1]);
      const isStateChanged = animationState !== lastSentAnimStateRef.current;

      if (!teleport && !isStateChanged && dx < 0.005 && dy < 0.005 && dz < 0.005 && dry < 0.01 && animationState === 'idle') {
        return;
      }

      lastSentAnimStateRef.current = animationState;
      lastMoveSentRef.current = now;
      lastSentPosRef.current = position;
      lastSentRotRef.current = rotation;

      wsRef.current.send(
        JSON.stringify({
          type: MultiplayerMessageType.MOVE_INPUT,
          payload: {
            position,
            rotation,
            animationState,
            timestamp: now,
            teleport,
          },
        })
      );
    },
    []
  );

  // Send chat message
  const sendChat = useCallback((content: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN || !content.trim()) return;

    wsRef.current.send(
      JSON.stringify({
        type: MultiplayerMessageType.SEND_CHAT,
        payload: {
          content: content.trim(),
        },
      })
    );
  }, []);

  // Send exhibit interaction
  const sendInteraction = useCallback((objectId: string, action: 'inspect' | 'play_audio' | 'stop_audio' | 'touch') => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    wsRef.current.send(
      JSON.stringify({
        type: MultiplayerMessageType.INTERACT,
        payload: {
          objectId,
          action,
        },
      })
    );
  }, []);

  // Send avatar configuration update
  const sendAvatarUpdate = useCallback((newAvatarConfig: AvatarConfig) => {
    avatarConfigRef.current = newAvatarConfig;
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    wsRef.current.send(
      JSON.stringify({
        type: MultiplayerMessageType.UPDATE_AVATAR,
        payload: {
          avatarConfig: newAvatarConfig,
        },
      })
    );
  }, []);

  // Send voice speaking state (halo indicator)
  const sendVoiceState = useCallback((isSpeaking: boolean) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    wsRef.current.send(
      JSON.stringify({
        type: MultiplayerMessageType.VOICE_STATE,
        payload: {
          isSpeaking,
        },
      })
    );
  }, []);

  return {
    connectionStatus,
    localSessionId,
    activePlayers,
    chatMessages,
    lastInteraction,
    latencyMs,
    sendMovement,
    sendChat,
    sendInteraction,
    sendAvatarUpdate,
    sendVoiceState,
  };
}
