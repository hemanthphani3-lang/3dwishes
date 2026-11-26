import { describe, it, expect } from 'vitest';
import {
  resolveSupabaseEnv,
  createBrowserSupabaseClient,
  checkSupabaseConnection,
} from '../lib/supabase';

describe('Browser Supabase Connector', () => {
  it('prefers publishable key when both publishable and anon keys are present', () => {
    const resolved = resolveSupabaseEnv({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key',
      VITE_SUPABASE_ANON_KEY: 'eyJ.anon.test',
    });

    expect(resolved).toEqual({
      url: 'https://example.supabase.co',
      key: 'sb_publishable_test_key',
      keyType: 'publishable',
    });
  });

  it('falls back to legacy anon key when publishable key is omitted', () => {
    const resolved = resolveSupabaseEnv({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'eyJ.anon.test',
    });

    expect(resolved).toEqual({
      url: 'https://example.supabase.co',
      key: 'eyJ.anon.test',
      keyType: 'anon',
    });
  });

  it('returns null when URL or keys are missing', () => {
    expect(resolveSupabaseEnv({})).toBeNull();
    expect(resolveSupabaseEnv({ VITE_SUPABASE_URL: 'https://example.supabase.co' })).toBeNull();
  });

  it('creates a Supabase client when provided explicit config', () => {
    const client = createBrowserSupabaseClient({
      url: 'https://example.supabase.co',
      key: 'sb_publishable_test_key',
      keyType: 'publishable',
    });

    expect(client).toBeDefined();
    expect(typeof client.from).toBe('function');
    expect(typeof client.auth.getSession).toBe('function');
  });

  it('returns unconfigured status cleanly when config is null', async () => {
    const status = await checkSupabaseConnection(null);
    expect(status.configured).toBe(false);
    expect(status.connected).toBe(false);
  });
});
