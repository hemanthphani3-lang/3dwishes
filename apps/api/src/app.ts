import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { UpdateProfileSchema } from '@experience-platform/validation';
import type { Json } from '@experience-platform/shared-types';
import {
  checkServerSupabaseHealth,
  createServiceRoleSupabaseClient,
  createUserSupabaseClient,
  resolveServerSupabaseEnv,
} from './lib/supabase';
import {
  createAuthMiddleware,
  defaultTokenVerifier,
  type AuthVariables,
  type TokenVerifier,
} from './middleware/auth';
import { securityHeaders } from './middleware/securityHeaders';
import {
  generalRateLimiter,
  invitationRateLimiter,
} from './middleware/rateLimiter';
import { experienceRoutes, publicExperienceRoutes } from './routes/experiences';
import { assetRoutes } from './routes/assets';
import { invitationRoutes, publicInvitationRoutes } from './routes/invitations';
import { livekitRoutes } from './routes/livekit';
import { moderationRoutes, experiencePermissionRoutes } from './routes/moderation';
import { avatarRoutes, publicAvatarRoutes } from './routes/avatar';

export interface ApiAppDependencies {
  verifyToken?: TokenVerifier;
  allowedOrigin?: string;
  disableRateLimiting?: boolean;
}

const DeleteAccountPayloadSchema = z.object({
  confirmation: z.literal('DELETE', {
    errorMap: () => ({ message: 'Type DELETE to confirm account deletion' }),
  }),
});

export function createApiApp(deps: ApiAppDependencies = {}) {
  const app = new Hono<{ Variables: AuthVariables }>();
  const origin = deps.allowedOrigin || process.env.WEB_BASE_URL || 'http://localhost:5173';

  // 1. Enterprise Security Headers
  app.use('*', securityHeaders);

  // 2. CORS configuration
  app.use(
    '/api/*',
    cors({
      origin,
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      credentials: true,
    })
  );

  // 3. Abuse Protection & Rate Limiting
  if (!deps.disableRateLimiting) {
    app.use('/api/*', generalRateLimiter);
    app.use('/api/v1/invitations/*', invitationRateLimiter);
  }

  // 4. Production Health Check & Monitoring
  const handleHealth = async (c: any) => {
    const supabase = await checkServerSupabaseHealth();
    const mem = process.memoryUsage();

    let multiplayer: { configured: boolean; reachable?: boolean; activeRooms?: number; error?: string } = {
      configured: Boolean(process.env.MULTIPLAYER_URL),
    };

    if (process.env.MULTIPLAYER_URL) {
      try {
        const mpUrl = new URL('/health', process.env.MULTIPLAYER_URL);
        const mpRes: any = await fetch(mpUrl, { signal: (AbortSignal as any).timeout ? (AbortSignal as any).timeout(2000) : undefined });
        if (mpRes.ok) {
          const mpData = (await mpRes.json()) as any;
          multiplayer = {
            configured: true,
            reachable: true,
            activeRooms: mpData.activeRooms,
          };
        } else {
          multiplayer = { configured: true, reachable: false, error: `HTTP ${mpRes.status}` };
        }
      } catch (err: any) {
        multiplayer = { configured: true, reachable: false, error: err.message };
      }
    }

    return c.json({
      status: supabase.configured && !supabase.reachable ? 'degraded' : 'ok',
      service: 'experience-platform-api',
      version: '1.0.0',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      memory: {
        rssMb: Math.round(mem.rss / 1024 / 1024),
        heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
      },
      supabase,
      multiplayer,
    });
  };

  app.get('/health', handleHealth);
  app.get('/api/v1/health', handleHealth);

  const requireAuth = createAuthMiddleware(deps.verifyToken ?? defaultTokenVerifier);

  app.get('/api/v1/profile', requireAuth, async (c) => {
    const user = c.get('user');
    const accessToken = c.get('accessToken');
    const supabase = createUserSupabaseClient(accessToken);

    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_config, created_at, updated_at')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      return c.json(
        {
          success: false,
          error: { code: 'PROFILE_FETCH_FAILED', message: error.message },
        },
        500
      );
    }

    return c.json({ success: true, data });
  });

  app.put('/api/v1/profile', requireAuth, async (c) => {
    const user = c.get('user');
    const accessToken = c.get('accessToken');
    const body = await c.req.json().catch(() => null);

    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid profile update payload',
            details: parsed.error.flatten(),
          },
        },
        400
      );
    }

    const supabase = createUserSupabaseClient(accessToken);
    const updates: { display_name?: string; avatar_config?: Json } = {};
    if (parsed.data.displayName !== undefined) {
      updates.display_name = parsed.data.displayName;
    }
    if (parsed.data.avatarConfig !== undefined) {
      updates.avatar_config = parsed.data.avatarConfig as unknown as Json;
    }

    if (Object.keys(updates).length === 0) {
      return c.json(
        {
          success: false,
          error: { code: 'EMPTY_UPDATE', message: 'No fields provided to update' },
        },
        400
      );
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select('id, display_name, avatar_config, created_at, updated_at')
      .single();

    if (error) {
      return c.json(
        {
          success: false,
          error: { code: 'PROFILE_UPDATE_FAILED', message: error.message },
        },
        400
      );
    }

    return c.json({ success: true, data });
  });

  app.get('/api/v1/templates', requireAuth, async (c) => {
    const accessToken = c.get('accessToken');
    const supabase = createUserSupabaseClient(accessToken);

    const { data, error } = await supabase
      .from('templates')
      .select(
        'id, slug, name, description, category, visual_style, version, thumbnail_path, max_objects, max_visitors, status, created_at, updated_at'
      )
      .eq('status', 'published')
      .order('created_at', { ascending: true });

    if (error) {
      return c.json(
        {
          success: false,
          error: { code: 'TEMPLATES_FETCH_FAILED', message: error.message },
        },
        500
      );
    }

    return c.json({ success: true, data: data ?? [] });
  });

  app.delete('/api/v1/account', requireAuth, async (c) => {
    const user = c.get('user');
    const body = await c.req.json().catch(() => null);
    const parsed = DeleteAccountPayloadSchema.safeParse(body);

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: {
            code: 'CONFIRMATION_REQUIRED',
            message: 'Account deletion requires explicit confirmation',
          },
        },
        400
      );
    }

    const env = resolveServerSupabaseEnv();
    if (!env?.serviceRoleKey) {
      return c.json(
        {
          success: false,
          error: {
            code: 'SERVICE_ROLE_UNCONFIGURED',
            message:
              'Account deletion requires server-side SUPABASE_SERVICE_ROLE_KEY configuration.',
          },
        },
        503
      );
    }

    const adminClient = createServiceRoleSupabaseClient(env);
    const { error } = await adminClient.auth.admin.deleteUser(user.id);
    if (error) {
      return c.json(
        {
          success: false,
          error: { code: 'ACCOUNT_DELETION_FAILED', message: error.message },
        },
        500
      );
    }

    return c.json({ success: true, data: { deletedUserId: user.id } });
  });

  // Public unauthenticated routes
  app.route('/api/v1/experiences', publicExperienceRoutes);
  app.route('/api/v1/invitations', publicInvitationRoutes);

  // Moderation routes (report submission, text filtering)
  app.use('/api/v1/moderation/*', async (c, next) => {
    if (c.req.path.endsWith('/sanitize-text')) {
      return next();
    }
    return requireAuth(c, next);
  });
  app.route('/api/v1/moderation', moderationRoutes);

  // Protected Experience, Asset, Invitation & Permissions routes
  app.use('/api/v1/experiences', requireAuth);
  app.use('/api/v1/experiences/*', async (c, next) => {
    if (
      c.req.path.endsWith('/public') ||
      c.req.path.endsWith('/raw') ||
      (c.req.path.includes('/assets/') && c.req.path.endsWith('/raw')) ||
      c.req.path.endsWith('/voice/token')
    ) {
      return next();
    }
    return requireAuth(c, next);
  });
  app.route('/api/v1/experiences', experienceRoutes);
  app.route('/api/v1/experiences', assetRoutes);
  app.route('/api/v1/experiences', invitationRoutes);
  app.route('/api/v1/experiences', experiencePermissionRoutes);
  app.route('/', livekitRoutes);

  // Avatar routes (Catalog is public; Loadouts, inventory, outfits require auth)
  app.route('/api/v1/avatar', publicAvatarRoutes);
  app.use('/api/v1/avatar/*', requireAuth);
  app.route('/api/v1/avatar', avatarRoutes);
  // Also mount at /api/avatar for shorthand client compatibility
  app.route('/api/avatar', publicAvatarRoutes);
  app.use('/api/avatar/*', requireAuth);
  app.route('/api/avatar', avatarRoutes);

  return app;
}
