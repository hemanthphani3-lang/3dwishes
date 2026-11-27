import { describe, it, expect, vi } from 'vitest';
import { createApiApp } from '../app';
import {
  generateInvitationCode,
  generateShareToken,
  hashToken,
  validateInvitation,
} from '../services/invitationService';
import {
  publishExperience,
  rollbackExperience,
} from '../services/publishService';
import { createDefaultScene } from '@experience-platform/scene-schema';

const mockUser = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'creator@example.com',
};

const mockVerifier = vi.fn().mockImplementation(async (token: string) => {
  if (token === 'valid-creator-token') {
    return mockUser;
  }
  return null;
});

describe('M5 Publishing, Versions & Invitations Engine', () => {
  const app = createApiApp({ verifyToken: mockVerifier });

  describe('Cryptographic Invitation Service', () => {
    it('generates high-entropy invitation codes matching MUSE-XXXXXX format', () => {
      const code1 = generateInvitationCode();
      const code2 = generateInvitationCode();

      expect(code1).toMatch(/^MUSE-[A-F0-9]{6}$/);
      expect(code2).toMatch(/^MUSE-[A-F0-9]{6}$/);
      expect(code1).not.toBe(code2);
    });

    it('generates unique high-entropy URL-safe share tokens', () => {
      const token1 = generateShareToken();
      const token2 = generateShareToken();

      expect(token1.length).toBeGreaterThanOrEqual(24);
      expect(token2.length).toBeGreaterThanOrEqual(24);
      expect(token1).not.toBe(token2);
    });

    it('hashes tokens deterministically with SHA-256', () => {
      const text = 'MUSE-123456';
      const hash1 = hashToken(text);
      const hash2 = hashToken(text);
      const hash3 = hashToken('MUSE-654321');

      expect(hash1).toBe(hash2);
      expect(hash1).not.toBe(hash3);
      expect(hash1).toHaveLength(64); // 256 bits in hex
    });

    it('validates active invitation codes and checks expiration', async () => {
      const expDate = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      const mockSupabase: any = {
        from: (table: string) => {
          if (table === 'invitations') {
            return {
              select: () => ({
                or: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: 'inv-123',
                      experience_id: 'exp-456',
                      status: 'active',
                      expires_at: expDate,
                      created_at: new Date().toISOString(),
                    },
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === 'experiences') {
            return {
              select: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: 'exp-456',
                      title: 'Grand Memory Gallery',
                      description: 'A place of celebration',
                      status: 'published',
                      current_version_id: 'ver-1',
                      max_visitors: 12,
                    },
                    error: null,
                  }),
                }),
              }),
            };
          }
          return {};
        },
      };

      const result = await validateInvitation(mockSupabase, 'MUSE-TEST01');
      expect(result.success).toBe(true);
      if (result.success) {
        expect((result as any).data.experience.title).toBe('Grand Memory Gallery');
        expect((result as any).data.experience.maxVisitors).toBe(12);
      }
    });

    it('rejects expired invitations with HTTP 410', async () => {
      const pastDate = new Date(Date.now() - 3600 * 1000).toISOString();
      const mockSupabase: any = {
        from: () => ({
          select: () => ({
            or: () => ({
              maybeSingle: async () => ({
                data: {
                  id: 'inv-expired',
                  experience_id: 'exp-456',
                  status: 'active',
                  expires_at: pastDate,
                },
                error: null,
              }),
            }),
          }),
        }),
      };

      const result = await validateInvitation(mockSupabase, 'MUSE-EXPIRED');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result as any).error.code).toBe('INVITATION_EXPIRED');
        expect(result.status).toBe(410);
      }
    });

    it('rejects revoked invitations with HTTP 410', async () => {
      const mockSupabase: any = {
        from: () => ({
          select: () => ({
            or: () => ({
              maybeSingle: async () => ({
                data: {
                  id: 'inv-revoked',
                  experience_id: 'exp-456',
                  status: 'revoked',
                  expires_at: null,
                },
                error: null,
              }),
            }),
          }),
        }),
      };

      const result = await validateInvitation(mockSupabase, 'MUSE-REVOKED');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result as any).error.code).toBe('INVITATION_REVOKED');
        expect(result.status).toBe(410);
      }
    });
  });

  describe('Publishing & Version History Service', () => {
    it('creates an immutable published version snapshot on valid draft', async () => {
      const validScene = createDefaultScene('memory-museum', 1);
      const insertedRows: any[] = [];

      const mockSupabase: any = {
        from: (table: string) => {
          if (table === 'experiences') {
            return {
              select: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: 'exp-publish-1',
                      creator_id: mockUser.id,
                      title: 'My Published Museum',
                      status: 'draft',
                      draft_scene: validScene,
                    },
                    error: null,
                  }),
                }),
              }),
              update: (fields: any) => ({
                eq: () => ({
                  select: () => ({
                    single: async () => {
                      return {
                        data: {
                          id: 'exp-publish-1',
                          title: 'My Published Museum',
                          status: fields.status,
                          current_version_id: fields.current_version_id,
                          published_at: fields.published_at,
                        },
                        error: null,
                      };
                    },
                  }),
                }),
              }),
            };
          }
          if (table === 'experience_versions') {
            return {
              select: () => ({
                eq: () => ({
                  order: () => ({
                    limit: async () => ({ data: [{ version_number: 2 }], error: null }),
                  }),
                }),
              }),
              insert: (row: any) => ({
                select: () => ({
                  single: async () => {
                    const rowWithId = { ...row, id: 'ver-uuid-3', created_at: new Date().toISOString() };
                    insertedRows.push(rowWithId);
                    return { data: rowWithId, error: null };
                  },
                }),
              }),
            };
          }
          return {};
        },
      };

      const result = await publishExperience(mockSupabase, 'exp-publish-1', mockUser.id);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.version.version_number).toBe(3);
        expect(result.data.experience.status).toBe('published');
        expect(result.data.experience.current_version_id).toBe('ver-uuid-3');
        expect(insertedRows).toHaveLength(1);
        expect(insertedRows[0].version_number).toBe(3);
      }
    });

    it('rejects publishing if draft scene fails schema validation', async () => {
      const mockSupabase: any = {
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: 'exp-publish-invalid',
                  creator_id: mockUser.id,
                  title: 'Corrupted Museum',
                  status: 'draft',
                  draft_scene: { corrupted: true }, // Invalid scene
                },
                error: null,
              }),
            }),
          }),
        }),
      };

      const result = await publishExperience(mockSupabase, 'exp-publish-invalid', mockUser.id);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('INVALID_SCENE_DATA');
        expect(result.status).toBe(422);
      }
    });

    it('rejects publishing if non-creator attempts to publish', async () => {
      const mockSupabase: any = {
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: 'exp-other-user',
                  creator_id: 'someone-else',
                  title: 'Other Museum',
                  status: 'draft',
                  draft_scene: createDefaultScene('memory-museum', 1),
                },
                error: null,
              }),
            }),
          }),
        }),
      };

      const result = await publishExperience(mockSupabase, 'exp-other-user', mockUser.id);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('FORBIDDEN');
        expect(result.status).toBe(403);
      }
    });

    it('rolls back draft scene to a prior version snapshot', async () => {
      const v1Scene = createDefaultScene('memory-museum', 1);
      v1Scene.environment.background = 'night-ambient';

      const mockSupabase: any = {
        from: (table: string) => {
          if (table === 'experiences') {
            return {
              select: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: { id: 'exp-1', creator_id: mockUser.id },
                    error: null,
                  }),
                }),
              }),
              update: (fields: any) => ({
                eq: () => ({
                  select: () => ({
                    single: async () => ({
                      data: {
                        id: 'exp-1',
                        title: 'Rollback Test',
                        draft_scene: fields.draft_scene,
                        updated_at: fields.updated_at,
                      },
                      error: null,
                    }),
                  }),
                }),
              }),
            };
          }
          if (table === 'experience_versions') {
            return {
              select: () => ({
                eq: () => ({
                  eq: () => ({
                    maybeSingle: async () => ({
                      data: {
                        id: 'v1-id',
                        version_number: 1,
                        scene_data: v1Scene,
                      },
                      error: null,
                    }),
                  }),
                }),
              }),
            };
          }
          return {};
        },
      };

      const result = await rollbackExperience(mockSupabase, 'exp-1', 1, mockUser.id);
      expect(result.success).toBe(true);
      if (result.success) {
        expect((result as any).data.restoredVersion).toBe(1);
        expect(((result as any).data.draftScene as any).environment.background).toBe('night-ambient');
      }
    });
  });

  describe('HTTP Route Integration for M5', () => {
    it('allows unauthenticated visitors to hit public experience endpoint', async () => {
      const res = await app.request('/api/v1/experiences/exp-public-test/public', {
        method: 'GET',
      });
      // Route is reachable without 401 Unauthorized
      expect(res.status).not.toBe(401);
    });

    it('allows unauthenticated visitors to hit public invitation validation', async () => {
      const res = await app.request('/api/v1/invitations/validate?code=MUSE-TEST01', {
        method: 'GET',
      });
      // Route is reachable without 401 Unauthorized
      expect(res.status).not.toBe(401);
    });

    it('requires authentication for POST /api/v1/experiences/:id/publish', async () => {
      const res = await app.request('/api/v1/experiences/00000000-0000-0000-0000-000000000001/publish', {
        method: 'POST',
      });
      expect(res.status).toBe(401);
    });

    it('requires authentication for POST /api/v1/experiences/:id/rollback', async () => {
      const res = await app.request('/api/v1/experiences/00000000-0000-0000-0000-000000000001/rollback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionNumber: 1 }),
      });
      expect(res.status).toBe(401);
    });

    it('validates rollback body schema', async () => {
      const res = await app.request('/api/v1/experiences/00000000-0000-0000-0000-000000000001/rollback', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer valid-creator-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ versionNumber: -1 }), // negative number is invalid
      });
      expect(res.status).toBe(400);
      const body = (await res.json()) as any;
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
