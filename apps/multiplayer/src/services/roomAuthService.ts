import type { AvatarConfig } from '@experience-platform/shared-types';

export interface RoomAuthResult {
  authenticated: boolean;
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  error?: string;
}

const DEFAULT_AVATAR: AvatarConfig = {
  preset: 'avatar-vrm-male',
  gender: 'male',
  vrmUrl: '/avatars/male_avatar.vrm',
  hairStyle: 'classic',
  hairColor: '#3D352E',
  clothingPreset: 'suit',
  clothingColor: '#2C2219',
  skinTone: '#E4B382',
  accessories: [],
};

/**
 * Validates connection tickets, tokens, or guest sessions for room admittance
 */
export class RoomAuthService {
  public static async authenticateVisitor(
    token?: string,
    guestName?: string,
    customAvatar?: Partial<AvatarConfig>
  ): Promise<RoomAuthResult> {
    const avatar: AvatarConfig = {
      ...DEFAULT_AVATAR,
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
                ...avatar,
                ...(payload.user_metadata?.avatar_config || {}),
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
