import type { MiddlewareHandler } from 'hono';

export interface SecurityHeadersOptions {
  enableHsts?: boolean;
  contentSecurityPolicy?: string;
  frameGuard?: 'DENY' | 'SAMEORIGIN';
}

/**
 * Enterprise HTTP Security Headers Middleware
 * Protects against MIME-sniffing, clickjacking, XSS, and unauthorized cross-origin framing.
 */
export function createSecurityHeaders(options: SecurityHeadersOptions = {}): MiddlewareHandler {
  const {
    enableHsts = true,
    contentSecurityPolicy = "default-src 'self'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' wss: https:; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline';",
    frameGuard = 'SAMEORIGIN',
  } = options;

  return async (c, next) => {
    // 1. Prevent MIME type sniffing
    c.header('X-Content-Type-Options', 'nosniff');

    // 2. Clickjacking protection
    c.header('X-Frame-Options', frameGuard);

    // 3. Disable legacy buggy XSS auditor in older browsers
    c.header('X-XSS-Protection', '0');

    // 4. Strict Referrer Policy
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');

    // 5. Restrict sensitive browser features (Microphone permitted for LiveKit voice)
    c.header(
      'Permissions-Policy',
      'camera=(), microphone=(self), geolocation=(), payment=(), usb=()'
    );

    // 6. Cross-Origin policies for WebGL / WebAudio / SharedArrayBuffer isolation
    c.header('Cross-Origin-Opener-Policy', 'same-origin');
    c.header('Cross-Origin-Resource-Policy', 'cross-origin');

    // 7. HTTP Strict Transport Security (HSTS) in production or when enabled
    if (enableHsts) {
      c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }

    // 8. Content Security Policy (for API JSON / HTML previews)
    if (contentSecurityPolicy) {
      c.header('Content-Security-Policy', contentSecurityPolicy);
    }

    await next();
  };
}

export const securityHeaders = createSecurityHeaders();
