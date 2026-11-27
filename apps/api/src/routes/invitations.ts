import { Hono } from 'hono';
import { CreateInvitationSchema } from '@experience-platform/validation';
import {
  createUserSupabaseClient,
  createPublicServerSupabaseClient,
  createServiceRoleSupabaseClient,
  resolveServerSupabaseEnv,
} from '../lib/supabase';
import type { AuthVariables } from '../middleware/auth';
import {
  createInvitation,
  validateInvitation,
  listInvitations,
  revokeInvitation,
} from '../services/invitationService';

export const invitationRoutes = new Hono<{ Variables: AuthVariables }>();
export const publicInvitationRoutes = new Hono();

/**
 * Creator creates a new invitation code and share token
 */
invitationRoutes.post('/:experienceId/invitations', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');
  const body = await c.req.json().catch(() => ({}));

  const parsed = CreateInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid invitation creation parameters',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  const supabase = createUserSupabaseClient(accessToken);
  const result = await createInvitation(supabase, experienceId, user.id, {
    expiresInHours: parsed.data.expiresInHours,
    maxCapacity: parsed.data.maxCapacity,
  });

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data }, 201);
});

/**
 * Creator lists all invitations for an experience
 */
invitationRoutes.get('/:experienceId/invitations', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');

  const supabase = createUserSupabaseClient(accessToken);
  const result = await listInvitations(supabase, experienceId, user.id);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});

/**
 * Creator revokes an invitation
 */
invitationRoutes.delete('/:experienceId/invitations/:invitationId', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const invitationId = c.req.param('invitationId');

  const supabase = createUserSupabaseClient(accessToken);
  const result = await revokeInvitation(supabase, invitationId, user.id);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});

/**
 * Public invitation code/token validation (Unauthenticated)
 * Accessible via GET /api/v1/invitations/validate?code=... OR ?token=...
 */
publicInvitationRoutes.get('/validate', async (c) => {
  const code = c.req.query('code') || c.req.query('token');
  if (!code) {
    return c.json(
      { success: false, error: { code: 'MISSING_CODE', message: 'Invitation code or token query param is required' } },
      400
    );
  }

  const env = resolveServerSupabaseEnv();
  if (!env) {
    return c.json(
      { success: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'Backend Supabase is not configured' } },
      503
    );
  }

  const supabase = env.serviceRoleKey
    ? createServiceRoleSupabaseClient(env)
    : createPublicServerSupabaseClient(env);

  const result = await validateInvitation(supabase, code);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});

/**
 * Public invitation code/token validation (POST method)
 */
publicInvitationRoutes.post('/validate', async (c) => {
  const body = await c.req.json().catch(() => null);
  const code = body?.code || body?.token;

  if (!code || typeof code !== 'string') {
    return c.json(
      { success: false, error: { code: 'MISSING_CODE', message: 'Invitation code or token is required in request body' } },
      400
    );
  }

  const env = resolveServerSupabaseEnv();
  if (!env) {
    return c.json(
      { success: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'Backend Supabase is not configured' } },
      503
    );
  }

  const supabase = env.serviceRoleKey
    ? createServiceRoleSupabaseClient(env)
    : createPublicServerSupabaseClient(env);

  const result = await validateInvitation(supabase, code);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});
