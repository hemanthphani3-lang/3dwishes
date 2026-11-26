import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@experience-platform/shared-types';

export interface SupabaseClientConfig {
  url: string;
  key: string;
  keyType: 'publishable' | 'anon';
}

export interface SupabaseConnectionStatus {
  configured: boolean;
  connected: boolean;
  projectUrl?: string;
  authVersion?: string;
  error?: string;
}

/**
 * Resolves browser-safe Supabase environment configuration.
 * Prefers modern publishable key (sb_publishable_...) and falls back to legacy anon JWT.
 */
export function resolveSupabaseEnv(
  env: Record<string, string | undefined> = import.meta.env as Record<string, string | undefined>
): SupabaseClientConfig | null {
  const url = env.VITE_SUPABASE_URL?.trim();
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim();

  if (!url) {
    return null;
  }

  if (publishableKey) {
    return { url, key: publishableKey, keyType: 'publishable' };
  }

  if (anonKey) {
    return { url, key: anonKey, keyType: 'anon' };
  }

  return null;
}

export function isSupabaseConfigured(): boolean {
  return resolveSupabaseEnv() !== null;
}

export function createBrowserSupabaseClient(
  config?: SupabaseClientConfig
): SupabaseClient<Database> {
  const resolved = config ?? resolveSupabaseEnv();
  if (!resolved) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY).'
    );
  }

  return createClient<Database>(resolved.url, resolved.key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

let cachedClient: SupabaseClient<Database> | null = null;

export function getSupabaseClient(): SupabaseClient<Database> {
  if (!cachedClient) {
    cachedClient = createBrowserSupabaseClient();
  }
  return cachedClient;
}

/**
 * Verifies live reachability of the configured Supabase Auth & REST endpoints.
 */
export async function checkSupabaseConnection(
  config?: SupabaseClientConfig | null
): Promise<SupabaseConnectionStatus> {
  const resolved = config === undefined ? resolveSupabaseEnv() : config;
  if (!resolved) {
    return {
      configured: false,
      connected: false,
      error: 'Missing Supabase environment configuration',
    };
  }

  try {
    const response = await fetch(`${resolved.url}/auth/v1/health`, {
      headers: { apikey: resolved.key },
    });

    if (!response.ok) {
      return {
        configured: true,
        connected: false,
        projectUrl: resolved.url,
        error: `Auth health returned HTTP ${response.status}`,
      };
    }

    const payload = (await response.json()) as { version?: string };
    return {
      configured: true,
      connected: true,
      projectUrl: resolved.url,
      authVersion: payload.version,
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      projectUrl: resolved.url,
      error: err instanceof Error ? err.message : 'Network error connecting to Supabase',
    };
  }
}
