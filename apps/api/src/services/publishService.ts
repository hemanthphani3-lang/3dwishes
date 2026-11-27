import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@experience-platform/shared-types';
import { validateSceneData, type SceneData } from '@experience-platform/scene-schema';

export interface PublishResult {
  version: {
    id: string;
    version_number: number;
    created_at: string;
  };
  experience: {
    id: string;
    title: string;
    status: string;
    current_version_id: string | null;
    published_at: string | null;
  };
}

export interface PublishError {
  code: string;
  message: string;
  details?: unknown;
}

/**
 * Normalizes all exhibit asset and audio URLs in scene data to local raw endpoints
 */
export function normalizeSceneAssetUrls(scene: any, expId: string) {
  if (!scene || !Array.isArray(scene.objects)) return scene;
  const cloned = JSON.parse(JSON.stringify(scene));
  for (const obj of cloned.objects) {
    if (!obj || !obj.content) continue;
    // Normalize photo-frame / media exhibits
    if (obj.content.assetId && obj.content.assetId !== 'placeholder-photo') {
      const raw = `/api/v1/experiences/${expId}/assets/${obj.content.assetId}/raw`;
      if (!obj.content.assetUrl || obj.content.assetUrl.includes('supabase.co/storage')) {
        obj.content.assetUrl = raw;
      }
      if (!obj.content.imageUrl || obj.content.imageUrl.includes('supabase.co/storage')) {
        obj.content.imageUrl = raw;
      }
    }
    // Normalize audio attachments and audio players
    if (obj.content.audioAssetId) {
      const rawAudio = `/api/v1/experiences/${expId}/assets/${obj.content.audioAssetId}/raw`;
      if (!obj.content.audioUrl || obj.content.audioUrl.includes('supabase.co/storage')) {
        obj.content.audioUrl = rawAudio;
      }
    }
  }
  return cloned;
}

/**
 * Validates draft scene and creates an immutable published version snapshot
 */
export async function publishExperience(
  supabase: SupabaseClient<Database>,
  experienceId: string,
  userId: string
): Promise<{ success: true; data: PublishResult } | { success: false; error: PublishError; status: number }> {
  // 1. Fetch experience and verify ownership
  const { data: exp, error: expErr } = await supabase
    .from('experiences')
    .select('id, creator_id, title, status, draft_scene')
    .eq('id', experienceId)
    .maybeSingle();

  if (expErr || !exp) {
    return {
      success: false,
      error: { code: 'EXPERIENCE_NOT_FOUND', message: 'Experience not found' },
      status: 404,
    };
  }

  if (exp.creator_id !== userId) {
    return {
      success: false,
      error: { code: 'FORBIDDEN', message: 'Only the creator can publish this experience' },
      status: 403,
    };
  }

  if (!exp.draft_scene) {
    return {
      success: false,
      error: { code: 'EMPTY_DRAFT', message: 'Cannot publish an empty draft scene' },
      status: 400,
    };
  }

  // 2. Validate draft scene with strict SceneDataSchema
  const sceneValidation = validateSceneData(exp.draft_scene);
  if (!sceneValidation.success) {
    return {
      success: false,
      error: {
        code: 'INVALID_SCENE_DATA',
        message: 'Draft scene failed scene schema validation before publishing',
        details: sceneValidation.errors,
      },
      status: 422,
    };
  }

  const sceneData = sceneValidation.data as SceneData;

  // 3. Object capacity check
  const MAX_SCENE_OBJECTS = 30;
  if (sceneData.objects && sceneData.objects.length > MAX_SCENE_OBJECTS) {
    return {
      success: false,
      error: {
        code: 'EXCEEDED_OBJECT_LIMIT',
        message: `Scene exceeds maximum allowed objects limit of ${MAX_SCENE_OBJECTS}`,
        details: { count: sceneData.objects.length, max: MAX_SCENE_OBJECTS },
      },
      status: 400,
    };
  }

  // 4. Asset reference integrity check
  const referencedAssetIds = new Set<string>();
  for (const obj of sceneData.objects || []) {
    if ('assetId' in obj && typeof obj.assetId === 'string' && obj.assetId) {
      referencedAssetIds.add(obj.assetId);
    }
    if ('audioAssetId' in obj && typeof obj.audioAssetId === 'string' && obj.audioAssetId) {
      referencedAssetIds.add(obj.audioAssetId);
    }
    if ('photoAssetIds' in obj && Array.isArray(obj.photoAssetIds)) {
      for (const id of obj.photoAssetIds) {
        if (typeof id === 'string' && id) referencedAssetIds.add(id);
      }
    }
  }

  if (referencedAssetIds.size > 0) {
    const assetIdList = Array.from(referencedAssetIds);
    const { data: assets, error: assetErr } = await supabase
      .from('experience_assets')
      .select('id, processing_status, owner_id')
      .in('id', assetIdList);

    if (assetErr) {
      return {
        success: false,
        error: { code: 'ASSET_VERIFICATION_FAILED', message: assetErr.message },
        status: 500,
      };
    }

    const foundIds = new Set((assets || []).map((a) => a.id));
    const missingIds = assetIdList.filter((id) => !foundIds.has(id));

    if (missingIds.length > 0) {
      return {
        success: false,
        error: {
          code: 'MISSING_ASSETS',
          message: 'Scene references assets that do not exist in this experience',
          details: { missingAssetIds: missingIds },
        },
        status: 422,
      };
    }

    const unreadyAssets = (assets || []).filter((a) => a.processing_status !== 'ready');
    if (unreadyAssets.length > 0) {
      return {
        success: false,
        error: {
          code: 'UNREADY_ASSETS',
          message: 'Some referenced assets have not finished processing',
          details: { unreadyAssetIds: unreadyAssets.map((a) => a.id) },
        },
        status: 422,
      };
    }
  }

  // 5. Query latest version number
  const { data: latestVersions } = await supabase
    .from('experience_versions')
    .select('version_number')
    .eq('experience_id', experienceId)
    .order('version_number', { ascending: false })
    .limit(1);

  const nextVersionNumber = (latestVersions?.[0]?.version_number ?? 0) + 1;

  // 6. Normalize asset URLs and insert new immutable experience version snapshot
  const normalizedSceneData = normalizeSceneAssetUrls(sceneData, experienceId);

  const { data: newVersion, error: versionErr } = await supabase
    .from('experience_versions')
    .insert({
      experience_id: experienceId,
      version_number: nextVersionNumber,
      scene_data: normalizedSceneData as unknown as Json,
      created_by: userId,
    })
    .select('id, version_number, created_at')
    .single();

  if (versionErr || !newVersion) {
    return {
      success: false,
      error: { code: 'VERSION_CREATION_FAILED', message: versionErr?.message || 'Failed to create version snapshot' },
      status: 500,
    };
  }

  // 7. Update experience status to 'published' and point to current_version_id
  const now = new Date().toISOString();
  const { data: updatedExp, error: updateErr } = await supabase
    .from('experiences')
    .update({
      status: 'published',
      current_version_id: newVersion.id,
      published_at: now,
      updated_at: now,
    })
    .eq('id', experienceId)
    .select('id, title, status, current_version_id, published_at')
    .single();

  if (updateErr || !updatedExp) {
    return {
      success: false,
      error: { code: 'EXPERIENCE_UPDATE_FAILED', message: updateErr?.message || 'Failed to update experience status' },
      status: 500,
    };
  }

  return {
    success: true,
    data: {
      version: newVersion,
      experience: updatedExp,
    },
  };
}

/**
 * List all published versions for an experience
 */
export async function getExperienceVersions(
  supabase: SupabaseClient<Database>,
  experienceId: string,
  userId: string
) {
  // Verify ownership or published status
  const { data: exp, error: expErr } = await supabase
    .from('experiences')
    .select('id, creator_id, status')
    .eq('id', experienceId)
    .maybeSingle();

  if (expErr || !exp) {
    return {
      success: false,
      error: { code: 'EXPERIENCE_NOT_FOUND', message: 'Experience not found' },
      status: 404,
    };
  }

  if (exp.creator_id !== userId && exp.status !== 'published') {
    return {
      success: false,
      error: { code: 'FORBIDDEN', message: 'You do not have access to these versions' },
      status: 403,
    };
  }

  const { data: versions, error } = await supabase
    .from('experience_versions')
    .select('id, version_number, created_at, created_by')
    .eq('experience_id', experienceId)
    .order('version_number', { ascending: false });

  if (error) {
    return {
      success: false,
      error: { code: 'VERSIONS_FETCH_FAILED', message: error.message },
      status: 500,
    };
  }

  return { success: true, data: versions ?? [] };
}

/**
 * Roll back draft scene to a prior published version snapshot
 */
export async function rollbackExperience(
  supabase: SupabaseClient<Database>,
  experienceId: string,
  versionNumber: number,
  userId: string
) {
  // 1. Verify creator ownership
  const { data: exp, error: expErr } = await supabase
    .from('experiences')
    .select('id, creator_id')
    .eq('id', experienceId)
    .maybeSingle();

  if (expErr || !exp) {
    return {
      success: false,
      error: { code: 'EXPERIENCE_NOT_FOUND', message: 'Experience not found' },
      status: 404,
    };
  }

  if (exp.creator_id !== userId) {
    return {
      success: false,
      error: { code: 'FORBIDDEN', message: 'Only creator can roll back versions' },
      status: 403,
    };
  }

  // 2. Fetch targeted version's scene_data
  const { data: versionRow, error: verErr } = await supabase
    .from('experience_versions')
    .select('id, version_number, scene_data')
    .eq('experience_id', experienceId)
    .eq('version_number', versionNumber)
    .maybeSingle();

  if (verErr || !versionRow) {
    return {
      success: false,
      error: { code: 'VERSION_NOT_FOUND', message: `Version ${versionNumber} not found for this experience` },
      status: 404,
    };
  }

  // 3. Overwrite draft_scene with version's scene_data
  const now = new Date().toISOString();
  const { data: updatedExp, error: updateErr } = await supabase
    .from('experiences')
    .update({
      draft_scene: versionRow.scene_data,
      updated_at: now,
    })
    .eq('id', experienceId)
    .select('id, title, draft_scene, updated_at')
    .single();

  if (updateErr || !updatedExp) {
    return {
      success: false,
      error: { code: 'ROLLBACK_FAILED', message: updateErr?.message || 'Failed to update draft scene' },
      status: 500,
    };
  }

  return {
    success: true,
    data: {
      experienceId,
      restoredVersion: versionNumber,
      draftScene: updatedExp.draft_scene,
      updatedAt: updatedExp.updated_at,
    },
  };
}

/**
 * Public visitor read of an experience and its published version
 */
export async function getPublicExperience(
  supabase: SupabaseClient<Database>,
  experienceId: string
) {
  // Fetch published experience
  const { data: exp, error: expErr } = await supabase
    .from('experiences')
    .select(
      'id, creator_id, template_id, title, description, status, current_version_id, max_visitors, voice_enabled, published_at'
    )
    .eq('id', experienceId)
    .eq('status', 'published')
    .maybeSingle();

  if (expErr || !exp) {
    return {
      success: false,
      error: { code: 'EXPERIENCE_NOT_FOUND', message: 'Experience not found or not published' },
      status: 404,
    };
  }

  if (!exp.current_version_id) {
    return {
      success: false,
      error: { code: 'NO_PUBLISHED_VERSION', message: 'Experience does not have an active published version' },
      status: 404,
    };
  }

  // Fetch current version scene data
  const { data: version, error: verErr } = await supabase
    .from('experience_versions')
    .select('id, version_number, scene_data, created_at')
    .eq('id', exp.current_version_id)
    .maybeSingle();

  if (verErr || !version) {
    return {
      success: false,
      error: { code: 'VERSION_NOT_FOUND', message: 'Current published scene version could not be loaded' },
      status: 500,
    };
  }

  // Fetch creator public profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_config')
    .eq('id', exp.creator_id)
    .maybeSingle();

  return {
    success: true,
    data: {
      experience: {
        id: exp.id,
        title: exp.title,
        description: exp.description,
        status: exp.status,
        maxVisitors: exp.max_visitors,
        voiceEnabled: exp.voice_enabled,
        publishedAt: exp.published_at,
      },
      currentVersion: {
        id: version.id,
        versionNumber: version.version_number,
        sceneData: normalizeSceneAssetUrls(version.scene_data, exp.id),
        createdAt: version.created_at,
      },
      creator: {
        id: exp.creator_id,
        displayName: profile?.display_name || 'Curator',
        avatarConfig: profile?.avatar_config || null,
      },
    },
  };
}
