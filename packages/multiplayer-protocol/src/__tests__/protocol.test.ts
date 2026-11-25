import { describe, it, expect } from 'vitest';
import {
  MoveInputPayloadSchema,
  SendChatPayloadSchema,
  JoinAuthPayloadSchema,
  validatePlayerVelocity,
  MultiplayerMessageType,
} from '../index';

describe('Multiplayer Protocol Verification', () => {
  it('validates a correct move input payload', () => {
    const validMove = {
      position: [1.2, 0.0, -3.5],
      rotation: [0, 1.57, 0],
      animationState: 'walking',
      timestamp: Date.now(),
    };
    const parsed = MoveInputPayloadSchema.safeParse(validMove);
    expect(parsed.success).toBe(true);
  });

  it('rejects invalid animation state in move payload', () => {
    const invalidMove = {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      animationState: 'flying_superman',
      timestamp: Date.now(),
    };
    const parsed = MoveInputPayloadSchema.safeParse(invalidMove);
    expect(parsed.success).toBe(false);
  });

  it('validates chat message length bounds', () => {
    expect(SendChatPayloadSchema.safeParse({ content: '' }).success).toBe(false);
    expect(SendChatPayloadSchema.safeParse({ content: '   ' }).success).toBe(false);
    expect(SendChatPayloadSchema.safeParse({ content: 'Hello everyone!' }).success).toBe(true);
    expect(SendChatPayloadSchema.safeParse({ content: 'x'.repeat(1001) }).success).toBe(false);
  });

  it('validates movement velocity limits correctly', () => {
    const posA: [number, number, number] = [0, 0, 0];
    const posB: [number, number, number] = [3, 0, 4]; // Distance is 5
    // 5 units in 1 second = 5 units/s (valid under 12 u/s)
    expect(validatePlayerVelocity(posA, posB, 1.0, 12.0)).toBe(true);

    // 5 units in 0.1 second = 50 units/s (impossible speed / teleport)
    expect(validatePlayerVelocity(posA, posB, 0.1, 12.0)).toBe(false);

    // Negative or zero time delta
    expect(validatePlayerVelocity(posA, posB, 0, 12.0)).toBe(false);
    expect(validatePlayerVelocity(posA, posB, -1, 12.0)).toBe(false);
  });

  it('has consistent message enum definitions', () => {
    expect(MultiplayerMessageType.JOIN_AUTH).toBe('join_auth');
    expect(MultiplayerMessageType.MOVE_INPUT).toBe('move_input');
    expect(MultiplayerMessageType.PLAYER_UPDATE).toBe('player_update');
  });

  it('validates join auth payload schema', () => {
    const validAuth = {
      experienceId: '123e4567-e89b-12d3-a456-426614174000',
      invitationCode: 'MUSE-7K9P2Q',
      authToken: 'auth-jwt-token-string',
    };
    expect(JoinAuthPayloadSchema.safeParse(validAuth).success).toBe(true);
  });
});
