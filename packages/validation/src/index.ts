import { z } from 'zod';

/**
 * Domain Validation Schemas for API Endpoints and Client Forms
 * Strict validation enforcing FR-001 through FR-013
 */

// User and Auth Validation
export const APPROVED_AVATAR_OPTIONS = {
  presets: [
    { id: 'avatar-classic-curator', label: 'Museum Curator' },
    { id: 'avatar-minimal-visitor', label: 'Modern Visitor' },
    { id: 'avatar-botanical-stroller', label: 'Botanical Explorer' },
    { id: 'avatar-vrm-male', label: 'VRM Male' },
    { id: 'avatar-vrm-female', label: 'VRM Female' },
  ],
  hairStyles: [
    { id: 'parted-classic', label: 'Classic Part' },
    { id: 'neat-short', label: 'Neat Crop' },
    { id: 'wavy-shoulder', label: 'Shoulder Waves' },
    { id: 'curated-bun', label: 'Gallery Bun' },
    { id: 'relaxed-waves', label: 'Relaxed Curls' },
  ],
  clothingPresets: [
    { id: 'tweed-jacket', label: 'Tweed Jacket' },
    { id: 'linen-cardigan', label: 'Linen Cardigan' },
    { id: 'tailored-overcoat', label: 'Tailored Overcoat' },
    { id: 'gallery-tunic', label: 'Gallery Tunic' },
  ],
  accessories: [
    { id: 'spectacles-gold', label: 'Gold Spectacles' },
    { id: 'satchel-leather', label: 'Leather Satchel' },
    { id: 'museum-lanyard', label: 'Visitor Pass' },
    { id: 'silk-scarf', label: 'Silk Scarf' },
  ],
  hairColors: ['#1A1816', '#2C2219', '#5D4037', '#8C6239', '#C8A97E', '#B0B0B0'],
  clothingColors: ['#263D33', '#46372A', '#8E7761', '#333333', '#8C2D2D', '#D5C7B5'],
  skinTones: ['#FCE4D4', '#F4D0B4', '#E4B382', '#D2A679', '#8D5524', '#523218'],
} as const;

export const DEFAULT_AVATAR_CONFIG = {
  preset: 'avatar-classic-curator',
  hairStyle: 'parted-classic',
  hairColor: '#2C2219',
  clothingPreset: 'tweed-jacket',
  clothingColor: '#46372A',
  skinTone: '#F4D0B4',
  accessories: [] as string[],
};

export const AvatarConfigSchema = z.object({
  preset: z.string().min(1, 'Preset is required'),
  hairStyle: z.string().min(1, 'Hair style is required'),
  hairColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Hair color must be a valid hex color'),
  clothingPreset: z.string().min(1, 'Clothing preset is required'),
  clothingColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Clothing color must be a valid hex color'),
  skinTone: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Skin tone must be a valid hex color'),
  accessories: z.array(z.string()).default([]),
  vrmUrl: z.string().optional(),
  gender: z.enum(['male', 'female']).optional(),
});

export const StrictAvatarConfigSchema = z.object({
  preset: z.enum([
    'avatar-classic-curator',
    'avatar-minimal-visitor',
    'avatar-botanical-stroller',
    'avatar-vrm-male',
    'avatar-vrm-female',
  ]),
  hairStyle: z.enum(['parted-classic', 'neat-short', 'wavy-shoulder', 'curated-bun', 'relaxed-waves']),
  hairColor: z.enum(['#1A1816', '#2C2219', '#5D4037', '#8C6239', '#C8A97E', '#B0B0B0']),
  clothingPreset: z.enum(['tweed-jacket', 'linen-cardigan', 'tailored-overcoat', 'gallery-tunic']),
  clothingColor: z.enum(['#263D33', '#46372A', '#8E7761', '#333333', '#8C2D2D', '#D5C7B5']),
  skinTone: z.enum(['#FCE4D4', '#F4D0B4', '#E4B382', '#D2A679', '#8D5524', '#523218']),
  accessories: z
    .array(z.enum(['spectacles-gold', 'satchel-leather', 'museum-lanyard', 'silk-scarf']))
    .max(3, 'Maximum 3 accessories allowed')
    .default([]),
  vrmUrl: z.string().optional(),
  gender: z.enum(['male', 'female']).optional(),
});

export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password too long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const RegisterUserSchema = z.object({
  email: z.string().email('Invalid email address').max(255),
  password: PasswordSchema,
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters')
    .max(30, 'Display name cannot exceed 30 characters'),
});

export const LoginUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address').max(255),
});

export const ResetPasswordSchema = z.object({
  password: PasswordSchema,
});

export const UpdateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters')
    .max(30, 'Display name cannot exceed 30 characters')
    .optional(),
  avatarConfig: StrictAvatarConfigSchema.optional(),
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
  confirmSnapshot: z.boolean().default(true),
});

export const RollbackExperienceSchema = z.object({
  versionNumber: z.number().int().positive('Version number must be a positive integer'),
});

// Invitation Validation
export const CreateInvitationSchema = z.object({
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
export const SupportedImageMimeTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
] as const;

export const SupportedAudioMimeTypes = [
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/wav',
  'audio/webm',
  'audio/ogg',
  'audio/aac',
] as const;

export const SupportedVideoMimeTypes = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
] as const;

export const SupportedAssetMimeTypes = [
  ...SupportedImageMimeTypes,
  ...SupportedAudioMimeTypes,
  ...SupportedVideoMimeTypes,
] as const;

export const AssetUploadMetadataSchema = z.object({
  experienceId: z.string().uuid(),
  filename: z.string().min(1).max(255),
  fileSize: z
    .number()
    .int()
    .positive()
    .max(100 * 1024 * 1024, 'File size cannot exceed 100MB'),
  mimeType: z.enum([
    ...SupportedImageMimeTypes,
    ...SupportedAudioMimeTypes,
    ...SupportedVideoMimeTypes,
  ]),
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
