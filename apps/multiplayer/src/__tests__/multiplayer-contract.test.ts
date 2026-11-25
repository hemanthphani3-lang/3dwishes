import { describe, it, expect } from 'vitest';
import { ExperienceRoomSession } from '../index';

describe('Multiplayer Room Session Contract', () => {
  const sampleAvatar = {
    preset: 'default',
    hairStyle: 'short',
    hairColor: '#2B1A0E',
    clothingPreset: 'suit',
    clothingColor: '#1A2421',
    skinTone: '#E4B382',
  };

  it('allows players to join up to max capacity', () => {
    const room = new ExperienceRoomSession({
      experienceId: '123e4567-e89b-12d3-a456-426614174000',
      publishedVersionId: '123e4567-e89b-12d3-a456-426614174001',
      maxVisitors: 2,
    });

    const join1 = room.onJoin('sess-1', 'user-1', 'Alice', sampleAvatar);
    expect(join1.success).toBe(true);
    expect(room.getPlayerCount()).toBe(1);

    const join2 = room.onJoin('sess-2', 'user-2', 'Bob', sampleAvatar);
    expect(join2.success).toBe(true);
    expect(room.getPlayerCount()).toBe(2);

    const join3 = room.onJoin('sess-3', 'user-3', 'Charlie', sampleAvatar);
    expect(join3.success).toBe(false);
    expect(join3.error).toBe('ROOM_CAPACITY_EXCEEDED');
    expect(room.getPlayerCount()).toBe(2);
  });

  it('removes players cleanly on leave', () => {
    const room = new ExperienceRoomSession({
      experienceId: '123e4567-e89b-12d3-a456-426614174000',
      publishedVersionId: '123e4567-e89b-12d3-a456-426614174001',
      maxVisitors: 5,
    });

    room.onJoin('sess-1', 'user-1', 'Alice', sampleAvatar);
    expect(room.getPlayerCount()).toBe(1);

    room.onLeave('sess-1');
    expect(room.getPlayerCount()).toBe(0);
  });

  it('updates valid player movement within speed envelope', () => {
    const room = new ExperienceRoomSession({
      experienceId: 'exp-1',
      publishedVersionId: 'ver-1',
      maxVisitors: 5,
    });

    room.onJoin('sess-1', 'user-1', 'Alice', sampleAvatar, [0, 0, 0]);

    // Reasonable movement 1 unit over normal delta
    const moveRes = room.onPlayerMove('sess-1', {
      position: [0.5, 0, 0.5],
      rotation: [0, 1.5, 0],
      animationState: 'walking',
      timestamp: Date.now(),
    });

    expect(moveRes.valid).toBe(true);
    expect(moveRes.state?.position).toEqual([0.5, 0, 0.5]);
  });

  it('rejects teleportation and excessive speed hacks', () => {
    const room = new ExperienceRoomSession({
      experienceId: 'exp-1',
      publishedVersionId: 'ver-1',
      maxVisitors: 5,
    });

    room.onJoin('sess-1', 'user-1', 'Alice', sampleAvatar, [0, 0, 0]);

    // Teleport 50 units away instantaneously
    const hackRes = room.onPlayerMove('sess-1', {
      position: [50, 0, 50],
      rotation: [0, 0, 0],
      animationState: 'running',
      timestamp: Date.now(),
    });

    expect(hackRes.valid).toBe(false);
  });
});
