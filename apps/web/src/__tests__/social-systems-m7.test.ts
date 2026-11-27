import { describe, it, expect } from 'vitest';
import {
  calculateDistance,
  calculateProximityGain,
  calculateProximityPan,
} from '../features/voice/ProximityAudioProcessor';
import {
  APPROVED_AVATAR_OPTIONS,
  DEFAULT_AVATAR_CONFIG,
  AvatarConfigSchema,
} from '@experience-platform/validation';
import type { ChatMessageBroadcastDTO } from '@experience-platform/multiplayer-protocol';

describe('Milestone 7 (M7) Social Systems, Avatars & Proximity Audio Tests', () => {
  describe('ProximityAudioProcessor — Spatial Distance Attenuation', () => {
    it('calculates exact 3D Euclidean distance', () => {
      const dist = calculateDistance([0, 0, 0], [3, 4, 0]);
      expect(dist).toBe(5);

      const dist3D = calculateDistance([1, 2, 3], [4, 6, 3]);
      expect(dist3D).toBe(5);
    });

    it('returns full volume (1.0) when distance is <= minDistance (2.0m)', () => {
      expect(calculateProximityGain(0)).toBe(1.0);
      expect(calculateProximityGain(1.0)).toBe(1.0);
      expect(calculateProximityGain(2.0)).toBe(1.0);
    });

    it('returns complete silence (0.0) when distance is >= maxDistance (15.0m)', () => {
      expect(calculateProximityGain(15.0)).toBe(0.0);
      expect(calculateProximityGain(20.0)).toBe(0.0);
      expect(calculateProximityGain(100.0)).toBe(0.0);
    });

    it('smoothly attenuates volume between minDistance and maxDistance', () => {
      const midpoint = 2.0 + (15.0 - 2.0) / 2; // 8.5m
      const gainMid = calculateProximityGain(midpoint);
      expect(gainMid).toBeCloseTo(0.5, 2);

      const gainClose = calculateProximityGain(4.0);
      const gainFar = calculateProximityGain(12.0);
      expect(gainClose).toBeGreaterThan(gainMid);
      expect(gainMid).toBeGreaterThan(gainFar);
    });

    it('supports smoothstep rolloff curve', () => {
      const gain = calculateProximityGain(8.5, { rolloff: 'smoothstep' });
      expect(gain).toBeCloseTo(0.5, 2);
      expect(gain).toBeGreaterThan(0);
      expect(gain).toBeLessThan(1);
    });

    it('calculates stereo panning based on listener position and orientation', () => {
      const listener: [number, number, number] = [0, 0, 0];
      const listenerYaw = 0; // Looking along negative Z

      // Source directly to the right (+X)
      const sourceRight: [number, number, number] = [5, 0, 0];
      const panRight = calculateProximityPan(listener, listenerYaw, sourceRight);
      expect(panRight).toBeCloseTo(1.0, 2);

      // Source directly to the left (-X)
      const sourceLeft: [number, number, number] = [-5, 0, 0];
      const panLeft = calculateProximityPan(listener, listenerYaw, sourceLeft);
      expect(panLeft).toBeCloseTo(-1.0, 2);

      // Source directly ahead (-Z)
      const sourceAhead: [number, number, number] = [0, 0, -5];
      const panAhead = calculateProximityPan(listener, listenerYaw, sourceAhead);
      expect(panAhead).toBeCloseTo(0, 2);
    });
  });

  describe('3D Avatar Customization Validation & Presets', () => {
    it('provides approved styles, hair, clothing, and accessories', () => {
      expect(APPROVED_AVATAR_OPTIONS.presets.length).toBeGreaterThanOrEqual(3);
      expect(APPROVED_AVATAR_OPTIONS.hairStyles.length).toBeGreaterThanOrEqual(5);
      expect(APPROVED_AVATAR_OPTIONS.clothingPresets.length).toBeGreaterThanOrEqual(4);
      expect(APPROVED_AVATAR_OPTIONS.skinTones.length).toBeGreaterThanOrEqual(6);
      expect(APPROVED_AVATAR_OPTIONS.accessories.length).toBeGreaterThanOrEqual(4);
    });

    it('validates default avatar configuration with Zod schema', () => {
      const parsed = AvatarConfigSchema.safeParse(DEFAULT_AVATAR_CONFIG);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.preset).toBe('avatar-classic-curator');
        expect(parsed.data.hairStyle).toBe('parted-classic');
        expect(parsed.data.clothingPreset).toBe('tweed-jacket');
      }
    });

    it('accepts customized accessories list within limits', () => {
      const customConfig = {
        ...DEFAULT_AVATAR_CONFIG,
        accessories: ['spectacles-gold', 'museum-lanyard'],
      };
      const parsed = AvatarConfigSchema.safeParse(customConfig);
      expect(parsed.success).toBe(true);
    });
  });

  describe('Experience Text Chat — Rate Limiting & Mute Filtering', () => {
    it('enforces maximum 3 messages per 5 second rate limit window', () => {
      const now = 10000;
      let timestamps: number[] = [];

      const trySend = (timestamp: number): boolean => {
        const recent = timestamps.filter((t) => timestamp - t < 5000);
        if (recent.length >= 3) return false;
        timestamps = [...recent, timestamp];
        return true;
      };

      // First 3 messages should be allowed
      expect(trySend(now)).toBe(true);
      expect(trySend(now + 1000)).toBe(true);
      expect(trySend(now + 2000)).toBe(true);

      // 4th message in the 5s window should be blocked
      expect(trySend(now + 2500)).toBe(false);

      // After 5s from the first message, sending should succeed again
      expect(trySend(now + 5100)).toBe(true);
    });

    it('filters out messages from muted visitors in roster', () => {
      const messages: ChatMessageBroadcastDTO[] = [
        { id: '1', senderId: 'user_alice', senderDisplayName: 'Alice', content: 'Stunning exhibit!', timestamp: 1000 },
        { id: '2', senderId: 'user_bob', senderDisplayName: 'Bob', content: 'Agreed, love the lighting.', timestamp: 2000 },
        { id: '3', senderId: 'user_spammer', senderDisplayName: 'Spammer', content: 'Buy coins!', timestamp: 3000 },
      ];

      const muted = new Set<string>(['user_spammer']);

      const visible = messages.filter((m) => !muted.has(m.senderId) && !muted.has(m.senderDisplayName));
      expect(visible.length).toBe(2);
      expect(visible.map((m) => m.senderDisplayName)).toEqual(['Alice', 'Bob']);

      // Unmuting restores the message
      muted.delete('user_spammer');
      const restored = messages.filter((m) => !muted.has(m.senderId) && !muted.has(m.senderDisplayName));
      expect(restored.length).toBe(3);
    });
  });
});
