/**
 * Shared Type Definitions for Interactive 3D Personal Experience Platform
 * Source of truth: Master PRD & Engineering Specification v1.0
 */

export type { Database, Json } from './database';

// User and Profile
export type UserRole = 'admin' | 'creator' | 'visitor';

export interface AvatarConfig {
  preset: string;
  hairStyle: string;
  hairColor: string;
  clothingPreset: string;
  clothingColor: string;
  skinTone: string;
  accessories?: string[];
  vrmUrl?: string;
  gender?: 'male' | 'female';
}

export interface Profile {
  id: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  createdAt: string;
  updatedAt: string;
}

// Templates
export type TemplateCategory = 'memorial' | 'celebration' | 'gallery' | 'educational' | 'personal';
export type VisualStyle = 'classical-museum' | 'minimalist' | 'botanical' | 'warm-ivory';
export type TemplateStatus = 'draft' | 'published' | 'archived';

export interface Template {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: TemplateCategory;
  visualStyle: VisualStyle;
  version: number;
  sceneConfig: Record<string, unknown>;
  thumbnailPath: string | null;
  maxObjects: number;
  maxVisitors: number;
  status: TemplateStatus;
  createdAt: string;
  updatedAt: string;
}

// Experiences and Versions
export type ExperienceStatus = 'draft' | 'published' | 'archived' | 'deleted';

export interface Experience {
  id: string;
  creatorId: string;
  templateId: string;
  title: string;
  description: string | null;
  status: ExperienceStatus;
  currentVersionId: string | null;
  draftScene?: Record<string, unknown> | null;
  maxVisitors: number;
  voiceEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ExperienceVersion {
  id: string;
  experienceId: string;
  versionNumber: number;
  sceneData: Record<string, unknown>;
  createdBy: string;
  createdAt: string;
}

// Experience Assets
export type AssetType = 'image' | 'audio' | 'video';
export type ProcessingStatus = 'pending' | 'processing' | 'ready' | 'failed';

export interface ExperienceAsset {
  id: string;
  experienceId: string;
  ownerId: string;
  assetType: AssetType;
  storagePath: string;
  mimeType: string;
  fileSize: number;
  metadata: {
    width?: number;
    height?: number;
    duration?: number;
    originalFilename?: string;
    thumbnailPath?: string;
    optimizedPath?: string;
  };
  processingStatus: ProcessingStatus;
  createdAt: string;
}

// Invitations
export type InvitationStatus = 'active' | 'revoked';

export interface Invitation {
  id: string;
  experienceId: string;
  codeHash: string;
  tokenHash: string;
  status: InvitationStatus;
  expiresAt: string | null;
  createdBy: string;
  createdAt: string;
}

export interface InvitationValidationResult {
  isValid: boolean;
  experienceId?: string;
  title?: string;
  maxVisitors?: number;
  voiceEnabled?: boolean;
  reason?: string;
  expiresAt?: string | null;
}

// Visitors
export interface ExperienceVisitor {
  id: string;
  experienceId: string;
  userId: string;
  firstJoinedAt: string;
  lastJoinedAt: string;
  totalVisits: number;
}

export interface VisitorPresence {
  sessionId: string;
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  joinedAt: number;
}

// Chat Messages
export interface ExperienceMessage {
  id: string;
  experienceId: string;
  senderId: string;
  senderDisplayName?: string;
  content: string;
  createdAt: string;
}

// Permissions and Moderation
export type PermissionType = 'blocked' | 'muted';

export interface ExperiencePermission {
  id: string;
  experienceId: string;
  userId: string;
  permission: PermissionType;
  createdBy: string;
  createdAt: string;
}

export type ReportType = 'inappropriate_content' | 'harassment' | 'hate_speech' | 'spam' | 'other';
export type ReportStatus = 'pending' | 'reviewing' | 'resolved' | 'dismissed';

export interface ModerationReport {
  id: string;
  reporterId: string;
  experienceId: string | null;
  reportedUserId: string | null;
  reportType: ReportType;
  description: string | null;
  status: ReportStatus;
  createdAt: string;
}

// Audit and Platform
export interface AuditLogEntry {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface PlatformSettings {
  id: string;
  settingKey: string;
  settingValue: Record<string, unknown>;
  description: string | null;
  updatedAt: string;
}
