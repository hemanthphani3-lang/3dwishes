/**
 * Application API Service Entry Point
 * Owns publishing, invitations, secure tokens, and storage signatures.
 */

import {
  checkServerSupabaseHealth,
  createPublicServerSupabaseClient,
  createServiceRoleSupabaseClient,
  resolveServerSupabaseEnv,
  type ServerSupabaseHealth,
} from './lib/supabase';

export {
  checkServerSupabaseHealth,
  createPublicServerSupabaseClient,
  createServiceRoleSupabaseClient,
  resolveServerSupabaseEnv,
  type ServerSupabaseHealth,
};

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded' | 'down';
  service: string;
  version: string;
  timestamp: string;
  supabase?: ServerSupabaseHealth;
}

export function handleHealthCheck(): HealthCheckResponse {
  return {
    status: 'ok',
    service: 'experience-platform-api',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  };
}

export async function handleDetailedHealthCheck(): Promise<HealthCheckResponse> {
  const supabase = await checkServerSupabaseHealth();
  return {
    status: supabase.configured && !supabase.reachable ? 'degraded' : 'ok',
    service: 'experience-platform-api',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    supabase,
  };
}

export const API_ROUTES = {
  HEALTH: '/api/v1/health',
  EXPERIENCES_PUBLISH: '/api/v1/experiences/:id/publish',
  INVITATIONS_VALIDATE: '/api/v1/invitations/validate',
  LIVEKIT_TOKEN: '/api/v1/livekit/token',
  ASSETS_SIGN_UPLOAD: '/api/v1/assets/sign-upload',
} as const;

export function main() {
  const port = process.env.PORT || 4000;
  // Node / Bun entry point
  return {
    port,
    routes: API_ROUTES,
    health: handleHealthCheck(),
  };
}
