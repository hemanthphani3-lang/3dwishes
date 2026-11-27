import { describe, it, expect, beforeEach } from 'vitest';
import { ExperienceRoom, type RoomClientConnection } from '../rooms/ExperienceRoom';
import { MultiplayerMessageType } from '@experience-platform/multiplayer-protocol';

describe('ExperienceRoom Multi-Client Sync & Validation', () => {
  let room: ExperienceRoom;
  const sampleAvatar = {
    preset: 'curator',
    hairStyle: 'classic',
    hairColor: '#3D352E',
    clothingPreset: 'suit',
    clothingColor: '#2C2219',
    skinTone: '#E4B382',
    accessories: [],
  };

  const createMockClient = (sessionId: string) => {
    const messages: any[] = [];
    const client: RoomClientConnection = {
      sessionId,
      send: (msg: string) => messages.push(JSON.parse(msg)),
      close: () => {},
    };
    return { client, messages };
  };

  beforeEach(() => {
    room = new ExperienceRoom({
      experienceId: 'exp-museum-001',
      publishedVersionId: 'v1',
      maxVisitors: 3,
    });
  });

  it('provisions room and sends ROOM_INIT with active players map on join', () => {
    const { client, messages } = createMockClient('sess-1');
    const result = room.handleJoin(client, 'user-1', 'Alice', sampleAvatar);

    expect(result.success).toBe(true);
    expect(room.getPlayerCount()).toBe(1);

    expect(messages.length).toBe(1);
    expect(messages[0].type).toBe(MultiplayerMessageType.ROOM_INIT);
    expect(messages[0].payload.experienceId).toBe('exp-museum-001');
    expect(messages[0].payload.players['sess-1'].displayName).toBe('Alice');
  });

  it('broadcasts PLAYER_JOINED to existing clients when a second client joins', () => {
    const client1 = createMockClient('sess-1');
    const client2 = createMockClient('sess-2');

    room.handleJoin(client1.client, 'user-1', 'Alice', sampleAvatar);
    room.handleJoin(client2.client, 'user-2', 'Bob', sampleAvatar);

    expect(room.getPlayerCount()).toBe(2);

    // client1 should have received PLAYER_JOINED for client2
    const joinMsg = client1.messages.find((m) => m.type === MultiplayerMessageType.PLAYER_JOINED);
    expect(joinMsg).toBeDefined();
    expect(joinMsg.payload.displayName).toBe('Bob');
    expect(joinMsg.payload.userId).toBe('user-2');
  });

  it('enforces room capacity limits', () => {
    const c1 = createMockClient('sess-1');
    const c2 = createMockClient('sess-2');
    const c3 = createMockClient('sess-3');
    const c4 = createMockClient('sess-4');

    expect(room.handleJoin(c1.client, 'u1', 'Alice', sampleAvatar).success).toBe(true);
    expect(room.handleJoin(c2.client, 'u2', 'Bob', sampleAvatar).success).toBe(true);
    expect(room.handleJoin(c3.client, 'u3', 'Charlie', sampleAvatar).success).toBe(true);

    const overflow = room.handleJoin(c4.client, 'u4', 'Diana', sampleAvatar);
    expect(overflow.success).toBe(false);
    expect(overflow.error).toBe('ROOM_CAPACITY_EXCEEDED');
    expect(room.getPlayerCount()).toBe(3);
  });

  it('validates player movement and broadcasts PLAYER_UPDATE to peers', () => {
    const c1 = createMockClient('sess-1');
    const c2 = createMockClient('sess-2');

    room.handleJoin(c1.client, 'u1', 'Alice', sampleAvatar, [0, 0, 0]);
    room.handleJoin(c2.client, 'u2', 'Bob', sampleAvatar, [0, 0, 0]);

    const moveValid = room.handleMove(c1.client, {
      position: [0.3, 0, 0.4],
      rotation: [0, 1.2, 0],
      animationState: 'walking',
      timestamp: Date.now(),
    });

    expect(moveValid).toBe(true);

    // c2 should receive c1's movement update
    const updateMsg = c2.messages.find((m) => m.type === MultiplayerMessageType.PLAYER_UPDATE);
    expect(updateMsg).toBeDefined();
    expect(updateMsg.payload.position).toEqual([0.3, 0, 0.4]);
    expect(updateMsg.payload.animationState).toBe('walking');
  });

  it('rejects out-of-bounds positions', () => {
    const c1 = createMockClient('sess-1');
    room.handleJoin(c1.client, 'u1', 'Alice', sampleAvatar);

    // Physical bounds are +-30m in X/Z
    const outOfBounds = room.handleMove(c1.client, {
      position: [100, 0, 0],
      rotation: [0, 0, 0],
      animationState: 'running',
      timestamp: Date.now(),
    });

    expect(outOfBounds).toBe(false);
  });

  it('broadcasts chat messages to all room members', () => {
    const c1 = createMockClient('sess-1');
    const c2 = createMockClient('sess-2');

    room.handleJoin(c1.client, 'u1', 'Alice', sampleAvatar);
    room.handleJoin(c2.client, 'u2', 'Bob', sampleAvatar);

    room.handleChat(c1.client, { content: 'Look at this historic photograph!' });

    const chat1 = c1.messages.find((m) => m.type === MultiplayerMessageType.CHAT_MESSAGE);
    const chat2 = c2.messages.find((m) => m.type === MultiplayerMessageType.CHAT_MESSAGE);

    expect(chat1).toBeDefined();
    expect(chat2).toBeDefined();
    expect(chat1.payload.content).toBe('Look at this historic photograph!');
    expect(chat1.payload.senderDisplayName).toBe('Alice');
  });

  it('broadcasts exhibit interactions to peers', () => {
    const c1 = createMockClient('sess-1');
    const c2 = createMockClient('sess-2');

    room.handleJoin(c1.client, 'u1', 'Alice', sampleAvatar);
    room.handleJoin(c2.client, 'u2', 'Bob', sampleAvatar);

    room.handleInteract(c1.client, { objectId: 'photo-frame-1', action: 'inspect' });

    const interactMsg = c2.messages.find((m) => m.type === MultiplayerMessageType.INTERACTION_BROADCAST);
    expect(interactMsg).toBeDefined();
    expect(interactMsg.payload.objectId).toBe('photo-frame-1');
    expect(interactMsg.payload.action).toBe('inspect');
  });

  it('broadcasts PLAYER_LEFT on graceful leave', () => {
    const c1 = createMockClient('sess-1');
    const c2 = createMockClient('sess-2');

    room.handleJoin(c1.client, 'u1', 'Alice', sampleAvatar);
    room.handleJoin(c2.client, 'u2', 'Bob', sampleAvatar);

    room.handleLeave('sess-1', true);

    expect(room.getPlayerCount()).toBe(1);
    const leftMsg = c2.messages.find((m) => m.type === MultiplayerMessageType.PLAYER_LEFT);
    expect(leftMsg).toBeDefined();
    expect(leftMsg.payload.sessionId).toBe('sess-1');
  });
});
