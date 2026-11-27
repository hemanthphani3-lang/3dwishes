import type { AvatarConfig, Json, Profile } from '@experience-platform/shared-types';
import {
  DEFAULT_AVATAR_CONFIG,
  StrictAvatarConfigSchema,
  UpdateProfileSchema,
} from '@experience-platform/validation';
import { getSupabaseClient } from '../lib/supabase';

function mapRowToProfile(row: {
  id: string;
  display_name: string;
  avatar_config: Json;
  created_at: string;
  updated_at: string;
}): Profile {
  const parsedAvatar = StrictAvatarConfigSchema.safeParse(row.avatar_config);
  return {
    id: row.id,
    displayName: row.display_name,
    avatarConfig: parsedAvatar.success ? parsedAvatar.data : DEFAULT_AVATAR_CONFIG,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchUserProfile(userId: string): Promise<Profile | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_config, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load profile: ${error.message}`);
  }

  return data ? mapRowToProfile(data) : null;
}

export async function upsertUserProfile(
  userId: string,
  input: { displayName: string; avatarConfig: AvatarConfig }
): Promise<Profile> {
  const validated = UpdateProfileSchema.safeParse(input);
  if (!validated.success) {
    throw new Error(validated.error.errors[0]?.message || 'Invalid profile data');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        display_name: validated.data.displayName || 'Curator',
        avatar_config: (validated.data.avatarConfig || DEFAULT_AVATAR_CONFIG) as unknown as Json,
      },
      { onConflict: 'id' }
    )
    .select('id, display_name, avatar_config, created_at, updated_at')
    .single();

  if (error) {
    throw new Error(`Unable to save profile: ${error.message}`);
  }

  return mapRowToProfile(data);
}

export async function requestAccountDeletion(accessToken: string): Promise<void> {
  const apiBase = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000' : '');
  const response = await fetch(`${apiBase}/api/v1/account`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ confirmation: 'DELETE' }),
  });

  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    error?: { message?: string };
  } | null;

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.error?.message || `Account deletion request failed (HTTP ${response.status})`
    );
  }
}
