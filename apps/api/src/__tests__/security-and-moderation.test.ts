import { describe, it, expect, beforeEach } from 'vitest';
import { createApiApp } from '../app';
import { MemoryStore, createRateLimiter } from '../middleware/rateLimiter';
import { sanitizeReflectionText } from '../services/moderationService';

describe('M10 Security, Abuse Protection & Moderation', () => {
  describe('Security Headers Middleware', () => {
    it('sets essential enterprise security headers on API responses', async () => {
      const app = createApiApp({ disableRateLimiting: true });
      const res = await app.request('/health');

      expect(res.status).toBe(200);
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('x-frame-options')).toBe('SAMEORIGIN');
      expect(res.headers.get('x-xss-protection')).toBe('0');
      expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
      expect(res.headers.get('permissions-policy')).toContain('microphone=(self)');
      expect(res.headers.get('strict-transport-security')).toContain('max-age=31536000');
    });
  });

  describe('Rate Limiter Middleware', () => {
    let testStore: MemoryStore;

    beforeEach(() => {
      testStore = new MemoryStore(10_000);
    });

    it('permits requests within quota and includes standard rate limit headers', async () => {
      const limiter = createRateLimiter(
        {
          windowMs: 60_000,
          max: 3,
          keyGenerator: () => 'test-client',
        },
        testStore
      );

      const app = createApiApp({ disableRateLimiting: true });
      // Apply limiter to a test path
      app.use('/test-limited', limiter);
      app.get('/test-limited', (c) => c.text('ok'));

      const res1 = await app.request('/test-limited');
      expect(res1.status).toBe(200);
      expect(res1.headers.get('ratelimit-limit')).toBe('3');
      expect(res1.headers.get('ratelimit-remaining')).toBe('2');

      const res2 = await app.request('/test-limited');
      expect(res2.status).toBe(200);
      expect(res2.headers.get('ratelimit-remaining')).toBe('1');
    });

    it('enforces HTTP 429 when quota is exceeded and returns Retry-After', async () => {
      const limiter = createRateLimiter(
        {
          windowMs: 60_000,
          max: 2,
          keyGenerator: () => 'test-abuser',
          message: 'Test rate limit exceeded',
        },
        testStore
      );

      const app = createApiApp({ disableRateLimiting: true });
      app.use('/test-blocked', limiter);
      app.get('/test-blocked', (c) => c.text('ok'));

      await app.request('/test-blocked'); // Request 1 (remaining: 1)
      await app.request('/test-blocked'); // Request 2 (remaining: 0)

      const blockedRes = await app.request('/test-blocked'); // Request 3 -> 429!
      expect(blockedRes.status).toBe(429);
      expect(blockedRes.headers.get('retry-after')).toBeDefined();

      const json = (await blockedRes.json()) as any;
      expect(json.success).toBe(false);
      expect(json.error.code).toBe('RATE_LIMIT_EXCEEDED');
      expect(json.error.message).toBe('Test rate limit exceeded');
    });
  });

  describe('Content Moderation & Text Sanitization', () => {
    it('leaves respectful reflection text intact', () => {
      const text = 'Walking through the Summer Sanctuary was peaceful and quiet.';
      const result = sanitizeReflectionText(text);

      expect(result.isClean).toBe(true);
      expect(result.sanitizedText).toBe(text);
      expect(result.flaggedCategories).toHaveLength(0);
    });

    it('redacts vulgar or abusive language in user reflections', () => {
      const text = 'This gallery is complete shit and fuck off';
      const result = sanitizeReflectionText(text);

      expect(result.isClean).toBe(false);
      expect(result.sanitizedText).toContain('****');
      expect(result.flaggedCategories).toContain('profanity_or_hate_speech');
    });

    it('provides sanitize-text API endpoint', async () => {
      const app = createApiApp({ disableRateLimiting: true });
      const res = await app.request('/api/v1/moderation/sanitize-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Beautiful artwork here' }),
      });

      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.success).toBe(true);
      expect(json.data.isClean).toBe(true);
      expect(json.data.sanitizedText).toBe('Beautiful artwork here');
    });
  });

  describe('Health & Observability Monitoring', () => {
    it('returns uptime and memory utilization metrics', async () => {
      const app = createApiApp({ disableRateLimiting: true });
      const res = await app.request('/health');

      expect(res.status).toBe(200);
      const json = (await res.json()) as any;

      expect(json.service).toBe('experience-platform-api');
      expect(json.version).toBe('1.0.0');
      expect(typeof json.uptimeSeconds).toBe('number');
      expect(json.memory).toBeDefined();
      expect(typeof json.memory.heapUsedMb).toBe('number');
      expect(json.supabase).toBeDefined();
    });
  });
});
