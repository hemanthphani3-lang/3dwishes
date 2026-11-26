import type {
  Experience,
  Template,
  TemplateCategory,
  VisualStyle,
} from '@experience-platform/shared-types';
import { getSupabaseClient } from '../lib/supabase';

export async function fetchMyExperiences(userId: string): Promise<Experience[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('experiences')
    .select(
      'id, creator_id, template_id, title, description, status, current_version_id, max_visitors, voice_enabled, created_at, updated_at, published_at'
    )
    .eq('creator_id', userId)
    .neq('status', 'deleted')
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load experiences: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    creatorId: row.creator_id,
    templateId: row.template_id,
    title: row.title,
    description: row.description,
    status: row.status,
    currentVersionId: row.current_version_id,
    maxVisitors: row.max_visitors,
    voiceEnabled: row.voice_enabled,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  }));
}

export async function fetchPublishedTemplates(): Promise<Template[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('templates')
    .select(
      'id, slug, name, description, category, visual_style, version, scene_config, thumbnail_path, max_objects, max_visitors, status, created_at, updated_at'
    )
    .eq('status', 'published')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to load templates: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: row.category as TemplateCategory,
    visualStyle: row.visual_style as VisualStyle,
    version: row.version,
    sceneConfig: (row.scene_config as Record<string, unknown>) ?? {},
    thumbnailPath: row.thumbnail_path,
    maxObjects: row.max_objects,
    maxVisitors: row.max_visitors,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}
