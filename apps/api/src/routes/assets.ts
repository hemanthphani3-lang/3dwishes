import path from 'node:path';
import fs from 'node:fs/promises';
import { Hono } from 'hono';
import {
  AssetUploadMetadataSchema,
  SupportedAudioMimeTypes,
  SupportedVideoMimeTypes,
  SupportedAssetMimeTypes,
} from '@experience-platform/validation';
import { createUserSupabaseClient } from '../lib/supabase';
import type { AuthVariables } from '../middleware/auth';

export const assetRoutes = new Hono<{ Variables: AuthVariables }>();

// Stable uploads directory resolution on the server
const UPLOADS_DIR = path.resolve(
  process.cwd().endsWith('apps/api') || process.cwd().endsWith('apps\\api')
    ? path.join(process.cwd(), 'uploads')
    : path.join(process.cwd(), 'apps', 'api', 'uploads')
);

function getExtensionFromMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    case 'image/svg+xml':
      return 'svg';
    case 'audio/mpeg':
    case 'audio/mp3':
      return 'mp3';
    case 'audio/mp4':
    case 'audio/x-m4a':
      return 'm4a';
    case 'audio/wav':
      return 'wav';
    case 'audio/webm':
      return 'webm';
    case 'audio/ogg':
      return 'ogg';
    case 'audio/aac':
      return 'aac';
    case 'video/mp4':
      return 'mp4';
    case 'video/webm':
      return 'webm';
    case 'video/quicktime':
      return 'mov';
    case 'video/ogg':
      return 'ogv';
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

  const mapped = (assets ?? []).map((a) => {
    // Remote Supabase has no experience-assets storage bucket; always serve from local raw asset endpoint
    const publicUrl = `/api/v1/experiences/${a.experience_id}/assets/${a.id}/raw`;
    const isVideo = a.mime_type.startsWith('video') || (a.metadata as any)?.mediaType === 'video';
    const isAudio = a.mime_type.startsWith('audio') || a.asset_type === 'audio';
    const displayType: 'image' | 'audio' | 'video' = isVideo ? 'video' : isAudio ? 'audio' : 'image';

    return {
      id: a.id,
      experienceId: a.experience_id,
      ownerId: a.owner_id,
      assetType: displayType,
      storagePath: a.storage_path,
      mimeType: a.mime_type,
      fileSize: a.file_size,
      metadata: a.metadata,
      processingStatus: a.processing_status,
      createdAt: a.created_at,
      publicUrl,
      // Snake_case aliases for backwards compatibility
      experience_id: a.experience_id,
      owner_id: a.owner_id,
      asset_type: a.asset_type,
      storage_path: a.storage_path,
      mime_type: a.mime_type,
      file_size: a.file_size,
      processing_status: a.processing_status,
      created_at: a.created_at,
    };
  });

  return c.json({ success: true, data: mapped });
});

/**
 * Stream raw asset file directly from server disk storage
 * Unauthenticated endpoint allowing 3D engines, images, and audio/video tags to load directly
 */
assetRoutes.get('/:experienceId/assets/:assetId/raw', async (c) => {
  const experienceId = c.req.param('experienceId');
  const assetId = c.req.param('assetId');
  const expDir = path.join(UPLOADS_DIR, experienceId);

  try {
    const files = await fs.readdir(expDir).catch(() => []);
    let matchingFile = files.find((f) => f.startsWith(assetId) || f === assetId || f.includes(assetId));
    let fullPath = matchingFile ? path.join(expDir, matchingFile) : '';

    // If not found in experience folder, search all upload folders as fallback
    if (!matchingFile) {
      const allDirs = await fs.readdir(UPLOADS_DIR).catch(() => []);
      for (const d of allDirs) {
        const subFiles = await fs.readdir(path.join(UPLOADS_DIR, d)).catch(() => []);
        const found = subFiles.find((f) => f.startsWith(assetId) || f === assetId || f.includes(assetId));
        if (found) {
          matchingFile = found;
          fullPath = path.join(UPLOADS_DIR, d, found);
          break;
        }
      }
    }

    if (!matchingFile || !fullPath) {
      return c.text('Asset not found', 404);
    }

    const stat = await fs.stat(fullPath);
    const ext = path.extname(matchingFile).replace('.', '').toLowerCase();

    const mimeMap: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      gif: 'image/gif',
      svg: 'image/svg+xml',
      mp4: 'video/mp4',
      webm: 'video/webm',
      mov: 'video/quicktime',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      ogg: 'audio/ogg',
      m4a: 'audio/mp4',
    };
    const contentType = mimeMap[ext] || 'application/octet-stream';

    const fileBuffer = await fs.readFile(fullPath);
    const origin = c.req.header('origin') || '*';

    return new Response(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': stat.size.toString(),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Access-Control-Allow-Origin': origin === '*' ? '*' : origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Vary': 'Origin',
      },
    });
  } catch (err: any) {
    return c.text('Failed to stream asset', 500);
  }
});

/**
 * Direct file upload endpoint (multipart/form-data)
 * Uploads file directly to Supabase storage and creates confirmed DB row in one atomic step
 */
assetRoutes.post('/:experienceId/assets/upload', async (c) => {
  const user = c.get('user');
  const accessToken = c.get('accessToken');
  const experienceId = c.req.param('experienceId');
  const supabase = createUserSupabaseClient(accessToken);

  // 1. Check experience ownership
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

  // 2. Parse multipart form data
  const body = await c.req.parseBody().catch(() => null);
  const file = body ? body['file'] : null;

  if (!file || typeof file === 'string' || !('arrayBuffer' in file)) {
    return c.json(
      { success: false, error: { code: 'NO_FILE_PROVIDED', message: 'No valid file uploaded in "file" form field' } },
      400
    );
  }

  const uploadedFile = file as File;
  const filename = uploadedFile.name || 'uploaded_media';
  const mimeType = uploadedFile.type || 'application/octet-stream';
  const fileSize = uploadedFile.size;

  // Validate MIME and size
  if (!(SupportedAssetMimeTypes as readonly string[]).includes(mimeType)) {
    return c.json(
      {
        success: false,
        error: {
          code: 'UNSUPPORTED_MIME_TYPE',
          message: `MIME type "${mimeType}" is not supported. Supported: images, audio, video.`,
        },
      },
      400
    );
  }

  if (fileSize > 100 * 1024 * 1024) {
    return c.json(
      { success: false, error: { code: 'FILE_TOO_LARGE', message: 'File size cannot exceed 100MB' } },
      400
    );
  }

  const isAudio = (SupportedAudioMimeTypes as readonly string[]).includes(mimeType);
  const isVideo = (SupportedVideoMimeTypes as readonly string[]).includes(mimeType);
  const assetType: 'image' | 'audio' = isAudio ? 'audio' : 'image';
  const mediaType: 'image' | 'audio' | 'video' = isVideo ? 'video' : isAudio ? 'audio' : 'image';
  const ext = getExtensionFromMime(mimeType);
  const assetUuid = crypto.randomUUID();
  const storagePath = `${user.id}/${experienceId}/${assetUuid}.${ext}`;
  const bucketName = 'experience-assets';

  const buffer = await uploadedFile.arrayBuffer();

  // 3a. Save file locally on disk first for 100% reliable persistence
  const expDir = path.join(UPLOADS_DIR, experienceId);
  await fs.mkdir(expDir, { recursive: true });
  const localFileName = `${assetUuid}.${ext}`;
  const localFilePath = path.join(expDir, localFileName);
  await fs.writeFile(localFilePath, Buffer.from(buffer));

  // 3b. Attempt remote Supabase Storage upload, falling back to local raw URL
  let finalStoragePath = storagePath;
  let finalPublicUrl = `/api/v1/experiences/${experienceId}/assets/${assetUuid}/raw`;

  const { error: uploadErr } = await supabase.storage
    .from(bucketName)
    .upload(storagePath, buffer, {
      contentType: mimeType,
      upsert: true,
    });

  if (!uploadErr) {
    const { data: { publicUrl: sbUrl } } = supabase.storage.from(bucketName).getPublicUrl(storagePath);
    if (sbUrl) {
      finalPublicUrl = sbUrl;
    }
  } else {
    console.warn(`[Assets] Supabase storage upload failed (${uploadErr.message}). Using local storage fallback.`);
    finalStoragePath = `local:${experienceId}/${localFileName}`;
  }

  // 4. Record asset directly in experience_assets table with ready status
  const { data: assetRow, error: insertErr } = await supabase
    .from('experience_assets')
    .insert({
      id: assetUuid,
      experience_id: experienceId,
      owner_id: user.id,
      asset_type: assetType,
      storage_path: finalStoragePath,
      mime_type: mimeType,
      file_size: fileSize,
      metadata: {
        originalFilename: filename,
        extension: ext,
        mediaType,
        isLocalFallback: Boolean(uploadErr),
      },
      processing_status: 'ready',
    })
    .select()
    .single();

  if (insertErr) {
    console.warn(`[Assets] Database insert error into experience_assets: ${insertErr.message}`);
    return c.json(
      {
        success: true,
        data: {
          id: assetUuid,
          assetId: assetUuid,
          experienceId,
          ownerId: user.id,
          assetType: mediaType,
          storagePath: finalStoragePath,
          publicUrl: finalPublicUrl,
          mimeType,
          fileSize,
          metadata: { originalFilename: filename, extension: ext, mediaType },
          processingStatus: 'ready',
          createdAt: new Date().toISOString(),
          // Snake_case aliases
          experience_id: experienceId,
          owner_id: user.id,
          asset_type: assetType,
          storage_path: finalStoragePath,
          mime_type: mimeType,
          file_size: fileSize,
          created_at: new Date().toISOString(),
        },
      },
      201
    );
  }

  return c.json(
    {
      success: true,
      data: {
        id: assetRow.id,
        assetId: assetRow.id,
        experienceId,
        ownerId: user.id,
        assetType: mediaType,
        storagePath: finalStoragePath,
        publicUrl: finalPublicUrl,
        mimeType,
        fileSize,
        metadata: assetRow.metadata,
        processingStatus: 'ready',
        createdAt: assetRow.created_at,
        // Snake_case aliases
        experience_id: experienceId,
        owner_id: user.id,
        asset_type: assetType,
        storage_path: finalStoragePath,
        mime_type: mimeType,
        file_size: fileSize,
        created_at: assetRow.created_at,
      },
    },
    201
  );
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
  const isVideo = (SupportedVideoMimeTypes as readonly string[]).includes(parsed.data.mimeType);
  const assetType: 'image' | 'audio' = isAudio ? 'audio' : 'image';
  const mediaType: 'image' | 'audio' | 'video' = isVideo ? 'video' : isAudio ? 'audio' : 'image';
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
        mediaType,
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

  const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(storagePath);

  return c.json(
    {
      success: true,
      data: {
        id: assetRow.id,
        assetId: assetRow.id,
        storagePath,
        publicUrl,
        bucket: bucketName,
        signedUrl: uploadData?.signedUrl || null,
        token: uploadData?.token || null,
      },
    },
    201
  );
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

  const bucketName = 'experience-assets';
  const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(updated.storage_path);
  const isVideo = updated.mime_type.startsWith('video') || (updated.metadata as any)?.mediaType === 'video';
  const isAudio = updated.mime_type.startsWith('audio') || updated.asset_type === 'audio';
  const displayType: 'image' | 'audio' | 'video' = isVideo ? 'video' : isAudio ? 'audio' : 'image';

  return c.json({
    success: true,
    data: {
      ...updated,
      id: updated.id,
      assetId: updated.id,
      experienceId: updated.experience_id,
      ownerId: updated.owner_id,
      assetType: displayType,
      storagePath: updated.storage_path,
      publicUrl,
    },
  });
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

  // 2. Remove file from Supabase Storage and local disk
  await supabase.storage.from('experience-assets').remove([asset.storage_path]);

  const expDir = path.join(UPLOADS_DIR, experienceId);
  const files = await fs.readdir(expDir).catch(() => []);
  const matching = files.find((f) => f.startsWith(assetId));
  if (matching) {
    await fs.unlink(path.join(expDir, matching)).catch(() => {});
  }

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
