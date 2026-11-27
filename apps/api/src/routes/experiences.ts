import { Hono } from 'hono';
import {
  CreateExperienceSchema,
  UpdateExperienceDraftSchema,
  RollbackExperienceSchema,
  PublishExperienceSchema,
} from '@experience-platform/validation';
import { validateSceneData, createDefaultScene } from '@experience-platform/scene-schema';
import type { Json } from '@experience-platform/shared-types';
import {
  createUserSupabaseClient,
  createPublicServerSupabaseClient,
  createServiceRoleSupabaseClient,
  resolveServerSupabaseEnv,
} from '../lib/supabase';
import type { AuthVariables } from '../middleware/auth';
import {
  publishExperience,
  getExperienceVersions,
  rollbackExperience,
  getPublicExperience,
} from '../services/publishService';

export const experienceRoutes = new Hono<{ Variables: AuthVariables }>();
export const publicExperienceRoutes = new Hono();

/**
 * List experiences owned by the authenticated creator
 */
experienceRoutes.get('/', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const supabase = createUserSupabaseClient(accessToken);

  const { data, error } = await supabase
    .from('experiences')
    .select(
      'id, creator_id, template_id, title, description, status, current_version_id, max_visitors, voice_enabled, draft_scene, created_at, updated_at, published_at'
    )
    .eq('creator_id', user.id)
    .neq('status', 'deleted')
    .order('updated_at', { ascending: false });

  if (error) {
    return c.json(
      { success: false, error: { code: 'EXPERIENCES_FETCH_FAILED', message: error.message } },
      500
    );
  }

  return c.json({ success: true, data: data ?? [] });
});

/**
 * Create a new experience from a template
 */
experienceRoutes.post('/', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const body = await c.req.json().catch(() => null);

  const parsed = CreateExperienceSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid experience creation parameters',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  const supabase = createUserSupabaseClient(accessToken);

  // 1. Fetch template to get slug and default scene
  const { data: template, error: tmplError } = await supabase
    .from('templates')
    .select('id, slug, version, name')
    .eq('id', parsed.data.templateId)
    .single();

  if (tmplError || !template) {
    return c.json(
      { success: false, error: { code: 'TEMPLATE_NOT_FOUND', message: 'Selected template not found' } },
      404
    );
  }

  // 2. Initialize default draft scene for this template
  const initialDraftScene = createDefaultScene(template.slug, template.version);

  // 3. Insert experience row
  const { data: experience, error: insertError } = await supabase
    .from('experiences')
    .insert({
      creator_id: user.id,
      template_id: template.id,
      title: parsed.data.title,
      description: parsed.data.description || '',
      max_visitors: parsed.data.maxVisitors || 10,
      voice_enabled: parsed.data.voiceEnabled ?? true,
      status: 'draft',
      draft_scene: initialDraftScene as unknown as Json,
    })
    .select()
    .single();

  if (insertError) {
    return c.json(
      { success: false, error: { code: 'EXPERIENCE_CREATE_FAILED', message: insertError.message } },
      500
    );
  }

  return c.json({ success: true, data: experience }, 201);
});

/**
 * Fetch a single experience (with draft scene for creator)
 */
experienceRoutes.get('/:id', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const id = c.req.param('id');
  const supabase = createUserSupabaseClient(accessToken);

  const { data: exp, error } = await supabase
    .from('experiences')
    .select(
      'id, creator_id, template_id, title, description, status, current_version_id, max_visitors, voice_enabled, draft_scene, created_at, updated_at, published_at'
    )
    .eq('id', id)
    .neq('status', 'deleted')
    .maybeSingle();

  if (error || !exp) {
    return c.json(
      { success: false, error: { code: 'EXPERIENCE_NOT_FOUND', message: 'Experience not found' } },
      404
    );
  }

  // Only the creator can view draft scene
  if (exp.creator_id !== user.id && exp.status !== 'published') {
    return c.json(
      { success: false, error: { code: 'FORBIDDEN', message: 'You do not have access to this draft' } },
      403
    );
  }

  return c.json({ success: true, data: exp });
});

/**
 * Auto-save / Update draft scene
 */
experienceRoutes.put('/:id/draft', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);

  const parsed = UpdateExperienceDraftSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid draft payload structure',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  // Validate the sceneData against strict SceneDataSchema
  const sceneValidation = validateSceneData(parsed.data.sceneData);
  if (!sceneValidation.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'INVALID_SCENE_DATA',
          message: 'Draft scene failed scene schema validation',
          details: sceneValidation.errors,
        },
      },
      422
    );
  }

  const supabase = createUserSupabaseClient(accessToken);

  // Verify ownership
  const { data: existing, error: fetchErr } = await supabase
    .from('experiences')
    .select('id, creator_id')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return c.json(
      { success: false, error: { code: 'EXPERIENCE_NOT_FOUND', message: 'Experience not found' } },
      404
    );
  }

  if (existing.creator_id !== user.id) {
    return c.json(
      { success: false, error: { code: 'FORBIDDEN', message: 'Only the creator can edit this draft' } },
      403
    );
  }

  const updateFields: Record<string, any> = {
    draft_scene: sceneValidation.data as unknown as Json,
    updated_at: new Date().toISOString(),
  };

  if (parsed.data.title) updateFields.title = parsed.data.title;
  if (parsed.data.description !== undefined) updateFields.description = parsed.data.description;
  if (parsed.data.maxVisitors !== undefined) updateFields.max_visitors = parsed.data.maxVisitors;
  if (parsed.data.voiceEnabled !== undefined) updateFields.voice_enabled = parsed.data.voiceEnabled;

  const { data: updated, error: updateErr } = await supabase
    .from('experiences')
    .update(updateFields as any)
    .eq('id', id)
    .select()
    .single();

  if (updateErr) {
    return c.json(
      { success: false, error: { code: 'DRAFT_SAVE_FAILED', message: updateErr.message } },
      500
    );
  }

  return c.json({ success: true, data: updated });
});

/**
 * Publish experience: Validates draft scene and creates immutable version snapshot
 */
experienceRoutes.post('/:id/publish', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));

  const parsed = PublishExperienceSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid publish request',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  const supabase = createUserSupabaseClient(accessToken);
  const result = await publishExperience(supabase, id, user.id);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data }, 200);
});

/**
 * List all published versions for an experience
 */
experienceRoutes.get('/:id/versions', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const id = c.req.param('id');

  const supabase = createUserSupabaseClient(accessToken);
  const result = await getExperienceVersions(supabase, id, user.id);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});

/**
 * Roll back draft scene to a prior published version snapshot
 */
experienceRoutes.post('/:id/rollback', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);

  const parsed = RollbackExperienceSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid rollback request parameters',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  const supabase = createUserSupabaseClient(accessToken);
  const result = await rollbackExperience(supabase, id, parsed.data.versionNumber, user.id);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});

/**
 * Public visitor read of a published experience (Unauthenticated)
 */
publicExperienceRoutes.get('/:id/public', async (c) => {
  const id = c.req.param('id');
  const env = resolveServerSupabaseEnv();
  if (!env) {
    return c.json(
      { success: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'Backend Supabase is not configured' } },
      503
    );
  }

  // Use service role if available for reliable public reading, otherwise public anon client
  const supabase = env.serviceRoleKey
    ? createServiceRoleSupabaseClient(env)
    : createPublicServerSupabaseClient(env);

  const result = await getPublicExperience(supabase, id);

  if (!result.success) {
    return c.json({ success: false, error: result.error }, result.status as any);
  }

  return c.json({ success: true, data: result.data });
});

