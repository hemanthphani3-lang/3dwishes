import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@experience-platform/shared-types';
import type { z } from 'zod';
import type { SubmitReportSchema, SetExperiencePermissionSchema } from '@experience-platform/validation';

export type SubmitReportInput = z.infer<typeof SubmitReportSchema>;
export type SetExperiencePermissionInput = z.infer<typeof SetExperiencePermissionSchema>;

// Prohibited terms for reflection space decency
const DISALLOWED_PATTERNS = [
  /\b(nazi|hitler|swastika|genocide)\b/i,
  /\b(kill\s+yourself|kys)\b/i,
  /\b(f+u+c+k+|s+h+i+t+|b+i+t+c+h+|a+s+s+h+o+l+e+)\b/i,
];

export interface TextSanitizationResult {
  isClean: boolean;
  sanitizedText: string;
  flaggedCategories: string[];
}

export function sanitizeReflectionText(input: string): TextSanitizationResult {
  let sanitized = input;
  let isClean = true;
  const flaggedCategories: string[] = [];

  for (const pattern of DISALLOWED_PATTERNS) {
    if (pattern.test(sanitized)) {
      isClean = false;
      flaggedCategories.push('profanity_or_hate_speech');
      sanitized = sanitized.replace(pattern, (match) => '*'.repeat(match.length));
    }
  }

  return {
    isClean,
    sanitizedText: sanitized,
    flaggedCategories,
  };
}

/**
 * Submit a moderation report
 */
export async function submitReport(
  supabase: SupabaseClient<Database>,
  reporterId: string,
  input: SubmitReportInput
) {
  const { data, error } = await supabase
    .from('reports_and_moderation')
    .insert({
      reporter_id: reporterId,
      experience_id: input.experienceId || null,
      reported_user_id: input.reportedUserId || null,
      report_type: input.reportType,
      description: input.description,
      status: 'pending',
    })
    .select('id, reporter_id, experience_id, reported_user_id, report_type, status, created_at')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: { code: 'REPORT_SUBMISSION_FAILED', message: error?.message || 'Failed to submit report' },
      status: 500,
    };
  }

  return {
    success: true,
    data,
  };
}

/**
 * Set an experience-level permission (block or mute visitor)
 */
export async function setExperiencePermission(
  supabase: SupabaseClient<Database>,
  creatorId: string,
  input: SetExperiencePermissionInput
) {
  // Verify creator owns the experience
  const { data: exp, error: expErr } = await supabase
    .from('experiences')
    .select('id, creator_id')
    .eq('id', input.experienceId)
    .maybeSingle();

  if (expErr || !exp || exp.creator_id !== creatorId) {
    return {
      success: false,
      error: { code: 'FORBIDDEN', message: 'Only creator can manage visitor permissions' },
      status: 403,
    };
  }

  const { data, error } = await supabase
    .from('experience_permissions')
    .upsert(
      {
        experience_id: input.experienceId,
        user_id: input.targetUserId,
        permission: input.permission,
        created_by: creatorId,
      },
      { onConflict: 'experience_id,user_id,permission' }
    )
    .select('id, experience_id, user_id, permission, created_at')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: { code: 'PERMISSION_UPDATE_FAILED', message: error?.message || 'Failed to set permission' },
      status: 500,
    };
  }

  return {
    success: true,
    data,
  };
}

/**
 * Revoke/delete an experience-level permission
 */
export async function removeExperiencePermission(
  supabase: SupabaseClient<Database>,
  creatorId: string,
  experienceId: string,
  targetUserId: string,
  permission: 'blocked' | 'muted'
) {
  const { error } = await supabase
    .from('experience_permissions')
    .delete()
    .eq('experience_id', experienceId)
    .eq('user_id', targetUserId)
    .eq('permission', permission)
    .eq('created_by', creatorId);

  if (error) {
    return {
      success: false,
      error: { code: 'PERMISSION_REVOKE_FAILED', message: error.message },
      status: 500,
    };
  }

  return {
    success: true,
    data: { experienceId, targetUserId, permission, status: 'revoked' },
  };
}

/**
 * List active restrictions for an experience
 */
export async function listExperiencePermissions(
  supabase: SupabaseClient<Database>,
  experienceId: string,
  creatorId: string
) {
  const { data, error } = await supabase
    .from('experience_permissions')
    .select('id, user_id, permission, created_at')
    .eq('experience_id', experienceId)
    .eq('created_by', creatorId);

  if (error) {
    return {
      success: false,
      error: { code: 'PERMISSIONS_FETCH_FAILED', message: error.message },
      status: 500,
    };
  }

  return {
    success: true,
    data: data ?? [],
  };
}
