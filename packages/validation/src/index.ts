import { z } from 'zod';

/**
 * Domain Validation Schemas for API Endpoints and Client Forms
 * Strict validation enforcing FR-001 through FR-013
 */

// User and Auth Validation
export const AvatarConfigSchema = z.object({
  preset: z.string().min(1, 'Preset is required'),
  hairStyle: z.string().min(1, 'Hair style is required'),
  hairColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Hair color must be a valid hex color'),
  clothingPreset: z.string().min(1, 'Clothing preset is required'),
  clothingColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Clothing color must be a valid hex color'),
  skinTone: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Skin tone must be a valid hex color'),
  accessories: z.array(z.string()).default([]),
});

export const RegisterUserSchema = z.object({
  email: z.string().email('Invalid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  displayName: z
    .string()
    .min(2, 'Display name must be at least 2 characters')
    .max(30, 'Display name cannot exceed 30 characters')
    .trim(),
});

export const LoginUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const UpdateProfileSchema = z.object({
  displayName: z
    .string()
    .min(2, 'Display name must be at least 2 characters')
    .max(30, 'Display name cannot exceed 30 characters')
    .trim()
    .optional(),
  avatarConfig: AvatarConfigSchema.optional(),
});

// Experience Validation
export const CreateExperienceSchema = z.object({
  templateId: z.string().uuid('Template ID must be a valid UUID'),
  title: z
    .string()
    .min(2, 'Title must be at least 2 characters')
    .max(100, 'Title cannot exceed 100 characters')
    .trim(),
  description: z.string().max(1000, 'Description cannot exceed 1000 characters').optional(),
  maxVisitors: z.number().int().min(1).max(20).default(10),
  voiceEnabled: z.boolean().default(true),
});

export const UpdateExperienceDraftSchema = z.object({
  title: z.string().min(2).max(100).trim().optional(),
  description: z.string().max(1000).optional(),
  sceneData: z.record(z.unknown()),
  maxVisitors: z.number().int().min(1).max(20).optional(),
  voiceEnabled: z.boolean().optional(),
});

export const PublishExperienceSchema = z.object({
  experienceId: z.string().uuid(),
  confirmSnapshot: z.boolean().refine((val) => val === true, {
    message: 'Must confirm published snapshot creation',
  }),
});

// Invitation Validation
export const CreateInvitationSchema = z.object({
  experienceId: z.string().uuid(),
  expiresInHours: z.number().int().min(1).max(720).optional(), // Max 30 days
  maxCapacity: z.number().int().min(1).max(50).optional(),
});

export const ValidateInvitationCodeSchema = z.object({
  code: z
    .string()
    .regex(/^[A-Z0-9]{4}-[A-Z0-9]{6}$/, 'Invitation code must match format XXXX-XXXXXX')
    .trim(),
});

// Asset Upload Validation
export const SupportedImageMimeTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const SupportedAudioMimeTypes = ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a'] as const;

export const AssetUploadMetadataSchema = z.object({
  experienceId: z.string().uuid(),
  filename: z.string().min(1).max(255),
  fileSize: z
    .number()
    .int()
    .positive()
    .max(25 * 1024 * 1024, 'File size cannot exceed 25MB'),
  mimeType: z.enum([...SupportedImageMimeTypes, ...SupportedAudioMimeTypes]),
});

// Moderation & Permissions
export const SubmitReportSchema = z.object({
  experienceId: z.string().uuid().optional(),
  reportedUserId: z.string().uuid().optional(),
  reportType: z.enum(['inappropriate_content', 'harassment', 'hate_speech', 'spam', 'other']),
  description: z.string().min(5).max(1000),
});

export const SetExperiencePermissionSchema = z.object({
  experienceId: z.string().uuid(),
  targetUserId: z.string().uuid(),
  permission: z.enum(['blocked', 'muted']),
});
