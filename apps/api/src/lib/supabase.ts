import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@experience-platform/shared-types';

export interface ServerSupabaseEnv {
  url: string;
  publicKey: string;
  serviceRoleKey?: string;
}

export interface ServerSupabaseHealth {
  configured: boolean;
  reachable: boolean;
  serviceRoleConfigured: boolean;
  authVersion?: string;
  error?: string;
}

export function resolveServerSupabaseEnv(
  env: Record<string, string | undefined> = process.env
): ServerSupabaseEnv | null {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL)?.trim();
  const publicKey = (
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_ANON_KEY
  )?.trim();

  if (!url || !publicKey) {
    return null;
  }

  return {
    url,
    publicKey,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY?.trim() || undefined,
  };
}

export function createPublicServerSupabaseClient(
  env?: ServerSupabaseEnv
): SupabaseClient<Database> {
  const resolved = env ?? resolveServerSupabaseEnv();
  if (!resolved) {
    throw new Error('Supabase server configuration is missing SUPABASE_URL or public API key.');
  }

  return createClient<Database>(resolved.url, resolved.publicKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function createUserSupabaseClient(
  accessToken: string,
  env?: ServerSupabaseEnv
): SupabaseClient<Database> {
  const resolved = env ?? resolveServerSupabaseEnv();
  if (!resolved) {
    throw new Error('Supabase server configuration is missing SUPABASE_URL or public API key.');
  }

  return createClient<Database>(resolved.url, resolved.publicKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function createServiceRoleSupabaseClient(
  env?: ServerSupabaseEnv
): SupabaseClient<Database> {
  const resolved = env ?? resolveServerSupabaseEnv();
  if (!resolved || !resolved.serviceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is required for privileged server operations (publishing, invitations, storage signing).'
    );
  }

  return createClient<Database>(resolved.url, resolved.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function checkServerSupabaseHealth(
  env?: ServerSupabaseEnv | null
): Promise<ServerSupabaseHealth> {
  const resolved = env === undefined ? resolveServerSupabaseEnv() : env;
  if (!resolved) {
    return {
      configured: false,
      reachable: false,
      serviceRoleConfigured: false,
      error: 'Missing Supabase server environment variables',
    };
  }

  try {
    const authRes: any = await fetch(`${resolved.url}/auth/v1/health`, {
      headers: { apikey: resolved.publicKey },
    });

    if (!authRes.ok) {
      return {
        configured: true,
        reachable: false,
        serviceRoleConfigured: Boolean(resolved.serviceRoleKey),
        error: `Supabase auth health returned HTTP ${authRes.status}`,
      };
    }

    const authBody = (await authRes.json()) as { version?: string };
    return {
      configured: true,
      reachable: true,
      serviceRoleConfigured: Boolean(resolved.serviceRoleKey),
      authVersion: authBody.version,
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      serviceRoleConfigured: Boolean(resolved.serviceRoleKey),
      error: err instanceof Error ? err.message : 'Failed to connect to Supabase',
    };
  }
}
