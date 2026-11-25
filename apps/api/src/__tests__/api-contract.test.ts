import { describe, it, expect } from 'vitest';
import { handleHealthCheck, API_ROUTES, main } from '../index';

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
});
