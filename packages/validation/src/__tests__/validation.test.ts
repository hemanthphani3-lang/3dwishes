import { describe, it, expect } from 'vitest';
import {
  RegisterUserSchema,
  ValidateInvitationCodeSchema,
  AssetUploadMetadataSchema,
  AvatarConfigSchema,
  StrictAvatarConfigSchema,
  DEFAULT_AVATAR_CONFIG,
  ForgotPasswordSchema,
  ResetPasswordSchema,
} from '../index';

describe('Validation Schemas', () => {
  it('validates compliant user registration', () => {
    const valid = {
      email: 'creator@example.com',
      password: 'SecurePassword123',
      displayName: 'Art Curator',
    };
    expect(RegisterUserSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects weak password without numbers or uppercase', () => {
    const weak = {
      email: 'creator@example.com',
      password: 'password',
      displayName: 'Art Curator',
    };
    expect(RegisterUserSchema.safeParse(weak).success).toBe(false);
  });

  it('validates invitation code format (e.g., MUSE-7K9P2Q)', () => {
    expect(ValidateInvitationCodeSchema.safeParse({ code: 'MUSE-7K9P2Q' }).success).toBe(true);
    expect(ValidateInvitationCodeSchema.safeParse({ code: 'INVALID' }).success).toBe(false);
    expect(ValidateInvitationCodeSchema.safeParse({ code: 'muse-7k9p2q' }).success).toBe(false);
    expect(ValidateInvitationCodeSchema.safeParse({ code: '1234-567890' }).success).toBe(true);
  });

  it('validates approved asset mime types and rejects executables', () => {
    const validImage = {
      experienceId: '123e4567-e89b-12d3-a456-426614174000',
      filename: 'family_photo.webp',
      fileSize: 1024 * 1024 * 2, // 2MB
      mimeType: 'image/webp' as const,
    };
    expect(AssetUploadMetadataSchema.safeParse(validImage).success).toBe(true);

    const maliciousFile = {
      experienceId: '123e4567-e89b-12d3-a456-426614174000',
      filename: 'malware.exe',
      fileSize: 1024,
      mimeType: 'application/x-msdownload',
    };
    expect(AssetUploadMetadataSchema.safeParse(maliciousFile).success).toBe(false);
  });

  it('validates avatar color hex codes', () => {
    const validAvatar = {
      preset: 'avatar-standard-1',
      hairStyle: 'short-curly',
      hairColor: '#2B1A0E',
      clothingPreset: 'curator-suit',
      clothingColor: '#1A2421',
      skinTone: '#E4B382',
      accessories: ['glasses-round'],
    };
    expect(AvatarConfigSchema.safeParse(validAvatar).success).toBe(true);

    const badColor = { ...validAvatar, hairColor: 'brown' };
    expect(AvatarConfigSchema.safeParse(badColor).success).toBe(false);
  });

  it('validates server-approved strict avatar configuration and rejects arbitrary presets', () => {
    expect(StrictAvatarConfigSchema.safeParse(DEFAULT_AVATAR_CONFIG).success).toBe(true);

    const unapproved = {
      ...DEFAULT_AVATAR_CONFIG,
      preset: 'custom-glb-hack',
    };
    expect(StrictAvatarConfigSchema.safeParse(unapproved).success).toBe(false);
  });

  it('validates forgot and reset password schemas', () => {
    expect(ForgotPasswordSchema.safeParse({ email: 'user@example.com' }).success).toBe(true);
    expect(ForgotPasswordSchema.safeParse({ email: 'not-an-email' }).success).toBe(false);
    expect(ResetPasswordSchema.safeParse({ password: 'NewPassword1' }).success).toBe(true);
    expect(ResetPasswordSchema.safeParse({ password: 'short' }).success).toBe(false);
  });
});
