import type { MiddlewareHandler } from 'hono';
import type { User } from '@supabase/supabase-js';
import { createPublicServerSupabaseClient, resolveServerSupabaseEnv } from '../lib/supabase';

export interface AuthVariables {
  user: User;
  accessToken: string;
}

export type TokenVerifier = (token: string) => Promise<User | null>;

export async function defaultTokenVerifier(token: string): Promise<User | null> {
  if (!resolveServerSupabaseEnv()) {
    return null;
  }
  const client = createPublicServerSupabaseClient();
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) {
    return null;
  }
  return data.user;
}

export function createAuthMiddleware(
  verifyToken: TokenVerifier = defaultTokenVerifier
): MiddlewareHandler<{ Variables: AuthVariables }> {
  return async (c, next) => {
    const authHeader = c.req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return c.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Missing or invalid Authorization header',
          },
        },
        401
      );
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return c.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Empty bearer token',
          },
        },
        401
      );
    }

    const user = await verifyToken(token);
    if (!user) {
      return c.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Invalid or expired authentication token',
          },
        },
        401
      );
    }

    c.set('user', user);
    c.set('accessToken', token);
    await next();
    return;
  };
}
