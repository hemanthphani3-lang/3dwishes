import type { MiddlewareHandler } from 'hono';

export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  keyGenerator?: (c: any) => string;
  message?: string;
  statusCode?: number;
  skipFailedRequests?: boolean;
}

interface ClientRecord {
  count: number;
  resetTime: number;
}

export class MemoryStore {
  private store = new Map<string, ClientRecord>();
  private sweepInterval: any;

  constructor(sweepIntervalMs: number = 60_000) {
    this.sweepInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, record] of this.store.entries()) {
        if (now > record.resetTime) {
          this.store.delete(key);
        }
      }
    }, sweepIntervalMs);

    if (this.sweepInterval.unref) {
      this.sweepInterval.unref();
    }
  }

  increment(key: string, windowMs: number): { count: number; resetTime: number } {
    const now = Date.now();
    const existing = this.store.get(key);

    if (!existing || now > existing.resetTime) {
      const record: ClientRecord = {
        count: 1,
        resetTime: now + windowMs,
      };
      this.store.set(key, record);
      return record;
    }

    existing.count += 1;
    return existing;
  }

  resetKey(key: string) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }

  destroy() {
    clearInterval(this.sweepInterval);
    this.store.clear();
  }
}

// Global default memory store for rate limiting
const defaultStore = new MemoryStore(60_000);

export function getClientIp(c: any): string {
  const forwarded = c.req.header('x-forwarded-for');
  if (forwarded) {
    const ips = forwarded.split(',');
    return ips[0].trim();
  }
  const realIp = c.req.header('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  const cfIp = c.req.header('cf-connecting-ip');
  if (cfIp) {
    return cfIp.trim();
  }
  return '127.0.0.1';
}

export function createRateLimiter(options: RateLimiterOptions, store: MemoryStore = defaultStore): MiddlewareHandler {
  const {
    windowMs,
    max,
    keyGenerator = (c) => {
      const authUser = c.get?.('user');
      if (authUser?.id) {
        return `user:${authUser.id}`;
      }
      return `ip:${getClientIp(c)}`;
    },
    message = 'Too many requests. Please try again later.',
    statusCode = 429,
  } = options;

  return async (c, next) => {
    const key = keyGenerator(c);
    const { count, resetTime } = store.increment(key, windowMs);
    const now = Date.now();
    const remainingTime = Math.max(0, Math.ceil((resetTime - now) / 1000));
    const remainingRequests = Math.max(0, max - count);

    c.header('RateLimit-Limit', max.toString());
    c.header('RateLimit-Remaining', remainingRequests.toString());
    c.header('RateLimit-Reset', remainingTime.toString());

    if (count > max) {
      c.header('Retry-After', remainingTime.toString());
      return c.json(
        {
          success: false,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message,
            retryAfterSeconds: remainingTime,
          },
        },
        statusCode as any
      );
    }

    return await next();
  };
}

/**
 * Predefined Rate Limiters tailored for production security
 */

// 1. Auth & Login attempts: 5 per minute per IP
export const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 5,
  keyGenerator: (c) => `auth:${getClientIp(c)}`,
  message: 'Too many authentication attempts. Please wait 60 seconds before trying again.',
});

// 2. Invitation code checks: 30 per minute per IP
export const invitationRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  keyGenerator: (c) => `invitation:${getClientIp(c)}`,
  message: 'Too many invitation validation attempts. Please slow down.',
});

// 3. Asset upload signature issuance: 15 per minute per authenticated user
export const assetUploadRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  keyGenerator: (c) => {
    const user = c.get?.('user');
    return user ? `asset:${user.id}` : `asset:${getClientIp(c)}`;
  },
  message: 'Upload rate limit exceeded (maximum 15 asset uploads per minute).',
});

// 4. Experience publishing: 10 per hour per creator
export const publishRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (c) => {
    const user = c.get?.('user');
    return user ? `publish:${user.id}` : `publish:${getClientIp(c)}`;
  },
  message: 'Publishing rate limit exceeded (maximum 10 releases per hour).',
});

// 5. General API requests: 120 per minute
export const generalRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  keyGenerator: (c) => `general:${getClientIp(c)}`,
  message: 'API rate limit exceeded.',
});
