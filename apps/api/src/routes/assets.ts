import { Hono } from 'hono';
import {
  AssetUploadMetadataSchema,
  SupportedAudioMimeTypes,
} from '@experience-platform/validation';
import { createUserSupabaseClient } from '../lib/supabase';
import type { AuthVariables } from '../middleware/auth';

export const assetRoutes = new Hono<{ Variables: AuthVariables }>();

function getExtensionFromMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'audio/mpeg':
    case 'audio/mp3':
      return 'mp3';
    case 'audio/mp4':
    case 'audio/x-m4a':
      return 'm4a';
    default:
      return 'bin';
  }
}

/**
 * List assets for an experience
 */
assetRoutes.get('/:experienceId/assets', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');
  const supabase = createUserSupabaseClient(accessToken);

  // Check experience ownership
  const { data: exp, error: expError } = await supabase
    .from('experiences')
    .select('id, creator_id')
    .eq('id', experienceId)
    .maybeSingle();

  if (expError || !exp) {
    return c.json(
      { success: false, error: { code: 'EXPERIENCE_NOT_FOUND', message: 'Experience not found' } },
      404
    );
  }

  if (exp.creator_id !== user.id) {
    return c.json(
      { success: false, error: { code: 'FORBIDDEN', message: 'Only experience owner can list assets' } },
      403
    );
  }

  const { data: assets, error: assetError } = await supabase
    .from('experience_assets')
    .select('id, experience_id, owner_id, asset_type, storage_path, mime_type, file_size, metadata, processing_status, created_at')
    .eq('experience_id', experienceId)
    .order('created_at', { ascending: false });

  if (assetError) {
    return c.json(
      { success: false, error: { code: 'ASSETS_FETCH_FAILED', message: assetError.message } },
      500
    );
  }

  return c.json({ success: true, data: assets ?? [] });
});

/**
 * Request an upload token and pre-signed URL for an asset
 */
assetRoutes.post('/:experienceId/assets/upload-token', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');
  const body = await c.req.json().catch(() => null);

  const parsed = AssetUploadMetadataSchema.safeParse({
    ...body,
    experienceId,
  });

  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid asset upload parameters',
          details: parsed.error.flatten(),
        },
      },
      400
    );
  }

  const supabase = createUserSupabaseClient(accessToken);

  // 1. Verify experience ownership
  const { data: exp, error: expError } = await supabase
    .from('experiences')
    .select('id, creator_id')
    .eq('id', experienceId)
    .maybeSingle();

  if (expError || !exp) {
    return c.json(
      { success: false, error: { code: 'EXPERIENCE_NOT_FOUND', message: 'Experience not found' } },
      404
    );
  }

  if (exp.creator_id !== user.id) {
    return c.json(
      { success: false, error: { code: 'FORBIDDEN', message: 'Only experience owner can upload assets' } },
      403
    );
  }

  // 2. Generate non-guessable storage path conforming to RLS: {user.id}/{experienceId}/{assetUuid}.{ext}
  const isAudio = (SupportedAudioMimeTypes as readonly string[]).includes(parsed.data.mimeType);
  const assetType = isAudio ? 'audio' : 'image';
  const ext = getExtensionFromMime(parsed.data.mimeType);
  const assetUuid = crypto.randomUUID();
  const storagePath = `${user.id}/${experienceId}/${assetUuid}.${ext}`;
  const bucketName = 'experience-assets';

  // 3. Create pre-signed upload URL in Supabase Storage
  const { data: uploadData, error: uploadErr } = await supabase.storage
    .from(bucketName)
    .createSignedUploadUrl(storagePath);

  if (uploadErr) {
    return c.json(
      { success: false, error: { code: 'STORAGE_TOKEN_FAILED', message: uploadErr.message } },
      500
    );
  }

  // 4. Record pending asset in experience_assets table
  const { data: assetRow, error: insertErr } = await supabase
    .from('experience_assets')
    .insert({
      id: assetUuid,
      experience_id: experienceId,
      owner_id: user.id,
      asset_type: assetType,
      storage_path: storagePath,
      mime_type: parsed.data.mimeType,
      file_size: parsed.data.fileSize,
      metadata: {
        originalFilename: parsed.data.filename,
        extension: ext,
      },
      processing_status: 'pending',
    })
    .select()
    .single();

  if (insertErr) {
    return c.json(
      { success: false, error: { code: 'ASSET_RECORD_FAILED', message: insertErr.message } },
      500
    );
  }

  return c.json({
    success: true,
    data: {
      assetId: assetRow.id,
      storagePath,
      bucket: bucketName,
      signedUrl: uploadData?.signedUrl || null,
      token: uploadData?.token || null,
    },
  }, 201);
});

/**
 * Confirm asset upload completion and mark processing_status = 'ready'
 */
assetRoutes.post('/:experienceId/assets/:assetId/confirm', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');
  const assetId = c.req.param('assetId');
  const supabase = createUserSupabaseClient(accessToken);

  const { data: updated, error } = await supabase
    .from('experience_assets')
    .update({ processing_status: 'ready' })
    .eq('id', assetId)
    .eq('experience_id', experienceId)
    .eq('owner_id', user.id)
    .select()
    .single();

  if (error || !updated) {
    return c.json(
      { success: false, error: { code: 'ASSET_CONFIRM_FAILED', message: error?.message || 'Asset not found' } },
      400
    );
  }

  return c.json({ success: true, data: updated });
});

/**
 * Delete an asset
 */
assetRoutes.delete('/:experienceId/assets/:assetId', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');
  const assetId = c.req.param('assetId');
  const supabase = createUserSupabaseClient(accessToken);

  // 1. Fetch asset to get storage path
  const { data: asset, error: fetchErr } = await supabase
    .from('experience_assets')
    .select('id, storage_path, owner_id')
    .eq('id', assetId)
    .eq('experience_id', experienceId)
    .maybeSingle();

  if (fetchErr || !asset) {
    return c.json(
      { success: false, error: { code: 'ASSET_NOT_FOUND', message: 'Asset not found' } },
      404
    );
  }

  if (asset.owner_id !== user.id) {
    return c.json(
      { success: false, error: { code: 'FORBIDDEN', message: 'Only owner can delete asset' } },
      403
    );
  }

  // 2. Remove file from Supabase Storage
  await supabase.storage.from('experience-assets').remove([asset.storage_path]);

  // 3. Delete database record
  const { error: delErr } = await supabase
    .from('experience_assets')
    .delete()
    .eq('id', assetId);

  if (delErr) {
    return c.json(
      { success: false, error: { code: 'ASSET_DELETE_FAILED', message: delErr.message } },
      500
    );
  }

  return c.json({ success: true, data: { deletedAssetId: assetId } });
});
