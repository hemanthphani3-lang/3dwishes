import { describe, it, expect } from 'vitest';
import {
  handleHealthCheck,
  API_ROUTES,
  main,
  resolveServerSupabaseEnv,
  createPublicServerSupabaseClient,
  createServiceRoleSupabaseClient,
  checkServerSupabaseHealth,
} from '../index';

describe('API Service Contract', () => {
  it('returns valid health check payload', () => {
    const health = handleHealthCheck();
    expect(health.status).toBe('ok');
    expect(health.service).toBe('experience-platform-api');
    expect(health.timestamp).toBeDefined();
  });

  it('exposes approved API routes for publishing, invitations and tokens', () => {
    expect(API_ROUTES.EXPERIENCES_PUBLISH).toBe('/api/v1/experiences/:id/publish');
    expect(API_ROUTES.INVITATIONS_VALIDATE).toBe('/api/v1/invitations/validate');
    expect(API_ROUTES.LIVEKIT_TOKEN).toBe('/api/v1/livekit/token');
  });

  it('initializes API configuration with valid route map', () => {
    const app = main();
    expect(app.port).toBeDefined();
    expect(app.health.status).toBe('ok');
  });

  it('resolves server Supabase configuration cleanly', () => {
    const resolved = resolveServerSupabaseEnv({
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
    });
    expect(resolved).toEqual({
      url: 'https://example.supabase.co',
      publicKey: 'sb_publishable_test',
      serviceRoleKey: undefined,
    });
  });

  it('creates public server client and rejects missing service role key', () => {
    const env = {
      url: 'https://example.supabase.co',
      publicKey: 'sb_publishable_test',
    };
    const publicClient = createPublicServerSupabaseClient(env);
    expect(publicClient).toBeDefined();
    expect(() => createServiceRoleSupabaseClient(env)).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });

  it('reports unconfigured Supabase health cleanly when env is null', async () => {
    const status = await checkServerSupabaseHealth(null);
    expect(status.configured).toBe(false);
    expect(status.reachable).toBe(false);
  });
});
