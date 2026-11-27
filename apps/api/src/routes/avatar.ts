import { Hono } from 'hono';
import { z } from 'zod';
import { AvatarLoadoutSchema } from '@experience-platform/avatar-types';
import { AVATAR_CATALOG } from '@experience-platform/avatar-assets';
import { createUserSupabaseClient } from '../lib/supabase';
import type { AuthVariables } from '../middleware/auth';

export const avatarRoutes = new Hono<{ Variables: AuthVariables }>();
export const publicAvatarRoutes = new Hono();

// Public: Fetch Centralized Asset Catalog
publicAvatarRoutes.get('/catalog', (c) => {
  return c.json({
    success: true,
    data: AVATAR_CATALOG,
  });
});

// Authenticated: Get Current Avatar Loadout
avatarRoutes.get('/loadout', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const supabase = createUserSupabaseClient(accessToken);

  const { data, error } = await (supabase as any)
    .from('avatar_profiles')
    .select('user_id, display_name, current_loadout, updated_at')
    .eq('user_id', user.id)
    .single();

  if (error && error.code !== 'PGRST116') {
    return c.json({ success: false, error: { code: 'AVATAR_LOADOUT_FETCH_FAILED', message: error.message } }, 500);
  }

  // Fallback to default loadout if profile doesn't exist yet
  const defaultLoadout = AVATAR_CATALOG.presets[0]?.loadout;
  const loadout = data?.current_loadout ?? defaultLoadout;

  return c.json({
    success: true,
    data: {
      userId: user.id,
      displayName: data?.display_name ?? user.email ?? 'Museum Visitor',
      loadout,
    },
  });
});

// Authenticated: Save / Update Avatar Loadout
const UpdateLoadoutSchema = z.object({
  loadout: AvatarLoadoutSchema,
});

avatarRoutes.put('/loadout', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const body = await c.req.json().catch(() => null);
  const parsed = UpdateLoadoutSchema.safeParse(body);

  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid avatar loadout payload',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  const supabase = createUserSupabaseClient(accessToken) as any;
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('avatar_profiles')
    .upsert({
      user_id: user.id,
      current_loadout: parsed.data.loadout,
      updated_at: now,
    })
    .select()
    .single();

  if (error) {
    return c.json({ success: false, error: { code: 'AVATAR_LOADOUT_SAVE_FAILED', message: error.message } }, 500);
  }

  return c.json({
    success: true,
    data: {
      userId: user.id,
      loadout: data.current_loadout,
      updatedAt: data.updated_at,
    },
  });
});

// Authenticated: Get Wardrobe Inventory
avatarRoutes.get('/inventory', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const supabase = createUserSupabaseClient(accessToken) as any;

  const { data, error } = await supabase
    .from('avatar_inventory')
    .select('item_id, item_category, unlocked_at')
    .eq('user_id', user.id);

  if (error) {
    return c.json({ success: false, error: { code: 'INVENTORY_FETCH_FAILED', message: error.message } }, 500);
  }

  return c.json({
    success: true,
    data: data ?? [],
  });
});

// Authenticated: List & Save Outfit Presets
avatarRoutes.get('/outfits', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const supabase = createUserSupabaseClient(accessToken) as any;

  const { data, error } = await supabase
    .from('avatar_saved_outfits')
    .select('id, name, loadout, created_at, updated_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return c.json({ success: false, error: { code: 'OUTFITS_FETCH_FAILED', message: error.message } }, 500);
  }

  return c.json({ success: true, data: data ?? [] });
});

const SaveOutfitSchema = z.object({
  name: z.string().min(1).max(50),
  loadout: AvatarLoadoutSchema,
});

avatarRoutes.post('/outfits', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const body = await c.req.json().catch(() => null);
  const parsed = SaveOutfitSchema.safeParse(body);

  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid outfit payload',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  const supabase = createUserSupabaseClient(accessToken) as any;
  const { data, error } = await supabase
    .from('avatar_saved_outfits')
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      loadout: parsed.data.loadout,
    })
    .select()
    .single();

  if (error) {
    return c.json({ success: false, error: { code: 'OUTFIT_SAVE_FAILED', message: error.message } }, 500);
  }

  return c.json({ success: true, data }, 201);
});
