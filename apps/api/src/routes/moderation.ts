import { Hono } from 'hono';
import { SubmitReportSchema, SetExperiencePermissionSchema } from '@experience-platform/validation';
import { createUserSupabaseClient } from '../lib/supabase';
import type { AuthVariables } from '../middleware/auth';
import {
  submitReport,
  setExperiencePermission,
  removeExperiencePermission,
  listExperiencePermissions,
  sanitizeReflectionText,
} from '../services/moderationService';

export const moderationRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * Submit a moderation report
 */
moderationRoutes.post('/reports', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const body = await c.req.json().catch(() => ({}));

  const parsed = SubmitReportSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid report submission payload',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  const supabase = createUserSupabaseClient(accessToken);
  const result = await submitReport(supabase, user.id, parsed.data);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data }, 201);
});

/**
 * Text sanitization endpoint
 */
moderationRoutes.post('/sanitize-text', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const text = typeof body?.text === 'string' ? body.text : '';

  const result = sanitizeReflectionText(text);
  return c.json({ success: true, data: result });
});

/**
 * Manage Experience Permissions (block/mute)
 */
export const experiencePermissionRoutes = new Hono<{ Variables: AuthVariables }>();

experiencePermissionRoutes.post('/:experienceId/permissions', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');
  const body = await c.req.json().catch(() => ({}));

  const parsed = SetExperiencePermissionSchema.safeParse({
    ...body,
    experienceId,
  });

  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid permission assignment payload',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  const supabase = createUserSupabaseClient(accessToken);
  const result = await setExperiencePermission(supabase, user.id, parsed.data);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});

experiencePermissionRoutes.get('/:experienceId/permissions', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');

  const supabase = createUserSupabaseClient(accessToken);
  const result = await listExperiencePermissions(supabase, experienceId, user.id);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});

experiencePermissionRoutes.delete('/:experienceId/permissions/:targetUserId', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');
  const targetUserId = c.req.param('targetUserId');
  const permission = (c.req.query('permission') || 'blocked') as 'blocked' | 'muted';

  const supabase = createUserSupabaseClient(accessToken);
  const result = await removeExperiencePermission(
    supabase,
    user.id,
    experienceId,
    targetUserId,
    permission
  );

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});
