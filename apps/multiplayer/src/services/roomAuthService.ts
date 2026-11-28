import type { AvatarConfig } from '@experience-platform/shared-types';

export interface RoomAuthResult {
  authenticated: boolean;
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  error?: string;
}

/**
 * Validates connection tickets, tokens, or guest sessions for room admittance
 */
export class RoomAuthService {
  public static async authenticateVisitor(
    token?: string,
    guestName?: string,
    customAvatar?: Partial<AvatarConfig>
  ): Promise<RoomAuthResult> {
    const isFemale =
      customAvatar?.preset === 'avatar-vrm-female' ||
      customAvatar?.gender === 'female' ||
      Boolean(customAvatar?.vrmUrl?.toLowerCase().includes('female'));

    const resolvedDefault: AvatarConfig = {
      preset: isFemale ? 'avatar-vrm-female' : 'avatar-vrm-male',
      gender: isFemale ? 'female' : 'male',
      vrmUrl: isFemale ? '/avatars/female_avatar.vrm' : '/avatars/male_avatar.vrm',
      hairStyle: 'classic',
      hairColor: isFemale ? '#4A3B32' : '#2C2219',
      clothingPreset: isFemale ? 'jacket' : 'suit',
      clothingColor: isFemale ? '#7C3AED' : '#1E293B',
      skinTone: '#F4D0B4',
      accessories: [],
    };

    const avatar: AvatarConfig = {
      ...resolvedDefault,
      ...(customAvatar || {}),
    };

    // 1. Authenticated user with JWT token
    if (token && token.length > 20 && token.includes('.')) {
      try {
        const parts = token.split('.');
        if (parts.length === 3 && parts[1]) {
          const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
          const userId = payload.sub || payload.user_id || payload.id;
          const displayName =
            payload.user_metadata?.display_name ||
            payload.user_metadata?.full_name ||
            payload.email?.split('@')[0] ||
            guestName ||
            'Museum Visitor';

          if (userId) {
            return {
              authenticated: true,
              userId,
              displayName,
              avatarConfig: {
                ...resolvedDefault,
                ...(payload.user_metadata?.avatar_config || {}),
                ...(customAvatar || {}),
              },
            };
          }
        }
      } catch {
        // Fall back to guest admittance if JWT parsing fails
      }
    }

    // 2. Guest Visitor admittance
    const guestId = `guest_${Math.random().toString(36).substring(2, 10)}`;
    const displayName = guestName?.trim() || `Visitor ${Math.floor(1000 + Math.random() * 9000)}`;

    return {
      authenticated: true,
      userId: guestId,
      displayName,
      avatarConfig: avatar,
    };
  }
}
