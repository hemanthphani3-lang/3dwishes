import { describe, it, expect } from 'vitest';
import type { User } from '@supabase/supabase-js';
import {
  handleHealthCheck,
  API_ROUTES,
  main,
  resolveServerSupabaseEnv,
  createPublicServerSupabaseClient,
  createServiceRoleSupabaseClient,
  checkServerSupabaseHealth,
  createApiApp,
} from '../index';

const mockUser = {
  id: '00000000-0000-0000-0000-000000000123',
  email: 'curator@example.com',
  app_metadata: {},
  user_metadata: {},
  aud: 'authenticated',
  created_at: new Date().toISOString(),
} as User;

describe('API Service Contract', () => {
  it('returns valid health check payload', () => {
    const health = handleHealthCheck();
    expect(health.status).toBe('ok');
    expect(health.service).toBe('experience-platform-api');
    expect(health.timestamp).toBeDefined();
  });

  it('exposes approved API routes for M1 and downstream milestones', () => {
    expect(API_ROUTES.PROFILE).toBe('/api/v1/profile');
    expect(API_ROUTES.TEMPLATES).toBe('/api/v1/templates');
    expect(API_ROUTES.ACCOUNT).toBe('/api/v1/account');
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

describe('API HTTP Endpoints & Auth Enforcement', () => {
  it('serves GET /api/v1/health cleanly', async () => {
    const app = createApiApp();
    const res = await app.request('/api/v1/health');
    expect(res.status).toBe(200);
    const json = (await res.json()) as { status: string; service: string };
    expect(json.service).toBe('experience-platform-api');
  });

  it('rejects unauthenticated requests to protected endpoints', async () => {
    const app = createApiApp({ verifyToken: async () => null });

    const profileRes = await app.request('/api/v1/profile');
    expect(profileRes.status).toBe(401);

    const templatesRes = await app.request('/api/v1/templates');
    expect(templatesRes.status).toBe(401);

    const deleteRes = await app.request('/api/v1/account', { method: 'DELETE' });
    expect(deleteRes.status).toBe(401);
  });

  it('rejects invalid token on protected endpoints', async () => {
    const app = createApiApp({ verifyToken: async () => null });
    const res = await app.request('/api/v1/profile', {
      headers: { Authorization: 'Bearer forged-token' },
    });
    expect(res.status).toBe(401);
  });

  it('rejects invalid profile update payloads with 400 VALIDATION_ERROR', async () => {
    const app = createApiApp({ verifyToken: async () => mockUser });
    const res = await app.request('/api/v1/profile', {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer valid-mock',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ displayName: 'A' }),
    });
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: { code: string } };
    expect(json.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires explicit confirmation and service role key for account deletion', async () => {
    const app = createApiApp({ verifyToken: async () => mockUser });

    const missingConfirm = await app.request('/api/v1/account', {
      method: 'DELETE',
      headers: {
        Authorization: 'Bearer valid-mock',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ confirmation: 'NO' }),
    });
    expect(missingConfirm.status).toBe(400);

    const originalKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    try {
      const noServiceRole = await app.request('/api/v1/account', {
        method: 'DELETE',
        headers: {
          Authorization: 'Bearer valid-mock',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ confirmation: 'DELETE' }),
      });
      expect([503]).toContain(noServiceRole.status);
    } finally {
      if (originalKey !== undefined) {
        process.env.SUPABASE_SERVICE_ROLE_KEY = originalKey;
      }
    }
  });
});
