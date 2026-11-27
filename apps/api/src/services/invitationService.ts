import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@experience-platform/shared-types';

export function hashToken(value: string): string {
  return crypto.createHash('sha256').update(value.trim()).digest('hex');
}

/**
 * Generate a cryptographically secure random invitation code matching `XXXX-XXXXXX`
 * e.g. MUSE-A9F23E
 */
export function generateInvitationCode(): string {
  const prefix = 'MUSE';
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase(); // 6 hex characters
  return `${prefix}-${suffix}`;
}

/**
 * Generate a high-entropy URL-safe share token
 */
export function generateShareToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export interface CreateInvitationOptions {
  expiresInHours?: number;
  maxCapacity?: number;
}

export async function createInvitation(
  supabase: SupabaseClient<Database>,
  experienceId: string,
  userId: string,
  options: CreateInvitationOptions = {}
) {
  // 1. Verify creator ownership
  const { data: exp, error: expErr } = await supabase
    .from('experiences')
    .select('id, creator_id, title')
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
      error: { code: 'FORBIDDEN', message: 'Only creator can create invitations for this experience' },
      status: 403,
    };
  }

  // 2. Generate secure code and token
  const code = generateInvitationCode();
  const token = generateShareToken();
  const codeHash = hashToken(code);
  const tokenHash = hashToken(token);

  let expiresAt: string | null = null;
  if (options.expiresInHours && options.expiresInHours > 0) {
    expiresAt = new Date(Date.now() + options.expiresInHours * 3600 * 1000).toISOString();
  }

  // 3. Insert into database
  const { data: invitation, error: insertErr } = await supabase
    .from('invitations')
    .insert({
      experience_id: experienceId,
      code_hash: codeHash,
      token_hash: tokenHash,
      status: 'active',
      expires_at: expiresAt,
      created_by: userId,
    })
    .select('id, experience_id, status, expires_at, created_at')
    .single();

  if (insertErr || !invitation) {
    return {
      success: false,
      error: { code: 'INVITATION_CREATE_FAILED', message: insertErr?.message || 'Failed to create invitation' },
      status: 500,
    };
  }

  // Return the plaintext code and token ONCE to the creator
  return {
    success: true,
    data: {
      id: invitation.id,
      experienceId: invitation.experience_id,
      code,
      token,
      expiresAt: invitation.expires_at,
      createdAt: invitation.created_at,
    },
  };
}

/**
 * Validate an invitation code or token (public, unauthenticated or authenticated)
 */
export async function validateInvitation(
  supabase: SupabaseClient<Database>,
  codeOrToken: string
) {
  if (!codeOrToken || typeof codeOrToken !== 'string') {
    return {
      success: false,
      error: { code: 'INVALID_CODE', message: 'Invitation code or token is required' },
      status: 400,
    };
  }

  const trimmed = codeOrToken.trim();
  const inputHash = hashToken(trimmed);

  // Look up by code_hash OR token_hash
  const { data: inv, error: invErr } = await supabase
    .from('invitations')
    .select('id, experience_id, status, expires_at, created_at')
    .or(`code_hash.eq.${inputHash},token_hash.eq.${inputHash}`)
    .maybeSingle();

  if (invErr || !inv) {
    return {
      success: false,
      error: { code: 'INVITATION_NOT_FOUND', message: 'Invitation code or token is invalid' },
      status: 404,
    };
  }

  if (inv.status !== 'active') {
    return {
      success: false,
      error: { code: 'INVITATION_REVOKED', message: 'This invitation has been revoked' },
      status: 410,
    };
  }

  if (inv.expires_at && new Date(inv.expires_at).getTime() < Date.now()) {
    return {
      success: false,
      error: { code: 'INVITATION_EXPIRED', message: 'This invitation has expired' },
      status: 410,
    };
  }

  // Fetch experience basic details
  const { data: exp, error: expErr } = await supabase
    .from('experiences')
    .select('id, title, description, status, current_version_id, max_visitors')
    .eq('id', inv.experience_id)
    .maybeSingle();

  if (expErr || !exp || exp.status === 'deleted') {
    return {
      success: false,
      error: { code: 'EXPERIENCE_UNAVAILABLE', message: 'The associated experience is unavailable' },
      status: 404,
    };
  }

  return {
    success: true,
    data: {
      invitationId: inv.id,
      experienceId: inv.experience_id,
      expiresAt: inv.expires_at,
      experience: {
        id: exp.id,
        title: exp.title,
        description: exp.description,
        status: exp.status,
        maxVisitors: exp.max_visitors,
      },
    },
  };
}

/**
 * List all invitations for an experience (creator only)
 */
export async function listInvitations(
  supabase: SupabaseClient<Database>,
  experienceId: string,
  userId: string
) {
  // Check ownership
  const { data: exp, error: expErr } = await supabase
    .from('experiences')
    .select('id, creator_id')
    .eq('id', experienceId)
    .maybeSingle();

  if (expErr || !exp || exp.creator_id !== userId) {
    return {
      success: false,
      error: { code: 'FORBIDDEN', message: 'Only creator can list invitations' },
      status: 403,
    };
  }

  const { data: invitations, error } = await supabase
    .from('invitations')
    .select('id, experience_id, status, expires_at, created_at')
    .eq('experience_id', experienceId)
    .order('created_at', { ascending: false });

  if (error) {
    return {
      success: false,
      error: { code: 'INVITATIONS_FETCH_FAILED', message: error.message },
      status: 500,
    };
  }

  return { success: true, data: invitations ?? [] };
}

/**
 * Revoke an invitation (creator only)
 */
export async function revokeInvitation(
  supabase: SupabaseClient<Database>,
  invitationId: string,
  userId: string
) {
  const { data: inv, error: invErr } = await supabase
    .from('invitations')
    .select('id, created_by, status')
    .eq('id', invitationId)
    .maybeSingle();

  if (invErr || !inv) {
    return {
      success: false,
      error: { code: 'INVITATION_NOT_FOUND', message: 'Invitation not found' },
      status: 404,
    };
  }

  if (inv.created_by !== userId) {
    return {
      success: false,
      error: { code: 'FORBIDDEN', message: 'Only invitation creator can revoke it' },
      status: 403,
    };
  }

  const { data: updated, error: updateErr } = await supabase
    .from('invitations')
    .update({ status: 'revoked' })
    .eq('id', invitationId)
    .select('id, status')
    .single();

  if (updateErr || !updated) {
    return {
      success: false,
      error: { code: 'REVOKE_FAILED', message: updateErr?.message || 'Failed to revoke invitation' },
      status: 500,
    };
  }

  return { success: true, data: updated };
}
