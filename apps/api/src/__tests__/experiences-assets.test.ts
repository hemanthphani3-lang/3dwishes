import { describe, it, expect, vi } from 'vitest';
import { createApiApp } from '../app';

const mockUser = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'creator@example.com',
};

const mockVerifier = vi.fn().mockImplementation(async (token: string) => {
  if (token === 'valid-creator-token') {
    return { valid: true, user: mockUser };
  }
  return { valid: false, error: 'Invalid token' };
});

describe('Experiences & Assets API Routes', () => {
  const app = createApiApp({ verifyToken: mockVerifier });

  it('rejects unauthenticated requests to /api/v1/experiences', async () => {
    const res = await app.request('/api/v1/experiences', {
      method: 'GET',
    });
    expect(res.status).toBe(401);
  });

  it('rejects invalid experience creation parameters', async () => {
    const res = await app.request('/api/v1/experiences', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-creator-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'A', // too short (< 2)
        templateId: 'not-a-uuid',
      }),
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as any;
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects invalid draft scene structure with 400 or 422', async () => {
    const res = await app.request('/api/v1/experiences/00000000-0000-0000-0000-000000000002/draft', {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer valid-creator-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sceneData: {
          schemaVersion: 1,
          // Missing required template, environment, spawn
        },
      }),
    });
    expect([400, 422]).toContain(res.status);
    const body = (await res.json()) as any;
    expect(body.success).toBe(false);
  });

  it('rejects unsupported asset MIME type or oversized files', async () => {
    const res = await app.request('/api/v1/experiences/00000000-0000-0000-0000-000000000002/assets/upload-token', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-creator-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        filename: 'malicious.exe',
        fileSize: 1024,
        mimeType: 'application/x-msdownload', // invalid
      }),
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as any;
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects asset upload requests exceeding 100MB limit', async () => {
    const res = await app.request('/api/v1/experiences/00000000-0000-0000-0000-000000000002/assets/upload-token', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-creator-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        filename: 'huge-video.mp4',
        fileSize: 120 * 1024 * 1024, // 120MB > 100MB
        mimeType: 'image/png',
      }),
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as any;
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });
});
