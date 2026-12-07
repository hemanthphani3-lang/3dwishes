import { z } from 'zod';

/**
 * 3D Scene Schema and Data Contracts
 * Validates scene definitions, object transforms, and environment configurations.
 */

// 3D Math and Transform Schemas
export const Vector3TupleSchema = z.tuple([z.number(), z.number(), z.number()]);
export type Vector3Tuple = z.infer<typeof Vector3TupleSchema>;

export const TransformSchema = z.object({
  position: Vector3TupleSchema,
  rotation: Vector3TupleSchema,
  scale: Vector3TupleSchema.default([1, 1, 1]),
});
export type Transform = z.infer<typeof TransformSchema>;

// Environment Configuration
export const LightingPresetSchema = z.enum([
  'warm',
  'gallery',
  'dramatic',
  'neutral',
  'candlelight',
]);
export type LightingPreset = z.infer<typeof LightingPresetSchema>;

export const BackgroundPresetSchema = z.enum([
  'neutral',
  'warm-ivory',
  'gallery-white',
  'night-ambient',
]);
export type BackgroundPreset = z.infer<typeof BackgroundPresetSchema>;

export const EnvironmentConfigSchema = z.object({
  lightingPreset: LightingPresetSchema.default('warm'),
  background: BackgroundPresetSchema.default('warm-ivory'),
  musicEnabled: z.boolean().default(false),
  musicAssetId: z.string().optional(),
  musicSourceType: z.enum(['mp3', 'youtube']).optional(),
  musicUrl: z.string().optional(),
  musicDataUrl: z.string().optional(),
  musicTitle: z.string().optional(),
  ambientVolume: z.number().min(0).max(1).default(0.5),
});
export type EnvironmentConfig = z.infer<typeof EnvironmentConfigSchema>;

// Spawn Configuration
export const SpawnConfigSchema = z.object({
  position: Vector3TupleSchema.default([0, 0, 5]),
  rotation: Vector3TupleSchema.default([0, 0, 0]),
});
export type SpawnConfig = z.infer<typeof SpawnConfigSchema>;

// Object Type Schemas for Memory Museum
export const PhotoFrameContentSchema = z.object({
  assetId: z.string({ required_error: 'Asset ID is required' }).min(1, 'Asset ID is required'),
  assetUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  dataUrl: z.string().optional(),
  mediaType: z.enum(['image', 'video']).default('image'),
  caption: z.string().max(120, 'Caption cannot exceed 120 characters').default(''),
  description: z.string().max(500, 'Description cannot exceed 500 characters').default(''),
  aspectRatio: z.number().positive().default(1),
  frameColor: z.string().default('#3D352E'),
  audioUrl: z.string().optional(),
  audioAssetId: z.string().optional(),
  audioLabel: z.string().optional(),
  audioDataUrl: z.string().optional(),
});
export type PhotoFrameContent = z.infer<typeof PhotoFrameContentSchema>;

export const TextPlaqueContentSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  body: z.string().max(2000, 'Body text cannot exceed 2000 characters'),
  style: z.enum(['marble', 'bronze', 'wood', 'glass']).default('bronze'),
});
export type TextPlaqueContent = z.infer<typeof TextPlaqueContentSchema>;

export const MemoryWallContentSchema = z.object({
  wallTitle: z.string().max(100).default('Memories'),
  photoAssetIds: z.array(z.string()).max(12, 'Maximum 12 photos per memory wall').default([]),
  layout: z.enum(['grid-2x2', 'grid-3x2', 'mosaic']).default('grid-3x2'),
});
export type MemoryWallContent = z.infer<typeof MemoryWallContentSchema>;

export const AudioPlayerContentSchema = z.object({
  audioAssetId: z.string().min(1, 'Audio asset ID is required'),
  audioUrl: z.string().optional(),
  audioDataUrl: z.string().optional(),
  label: z.string().max(100).default('Voice Recording'),
  autoPlay: z.boolean().default(false),
  loop: z.boolean().default(false),
  attenuationRange: z.number().min(1).max(50).default(12),
});
export type AudioPlayerContent = z.infer<typeof AudioPlayerContentSchema>;

export const WelcomeBoardContentSchema = z.object({
  welcomeTitle: z.string().min(1, 'Title is required').max(100),
  welcomeMessage: z.string().max(1000, 'Message cannot exceed 1000 characters'),
  creatorSignature: z.string().max(60).optional(),
});
export type WelcomeBoardContent = z.infer<typeof WelcomeBoardContentSchema>;

export const DecorativeObjectContentSchema = z.object({
  presetModel: z.enum(['plant-pedestal', 'sculpture-bust', 'bench', 'stanchion', 'archway']),
  materialFinish: z.enum(['brass', 'marble', 'dark-wood', 'stone']).default('marble'),
});
export type DecorativeObjectContent = z.infer<typeof DecorativeObjectContentSchema>;

// Generic Scene Object Schema
export const SceneObjectTypeSchema = z.enum([
  'photo-frame',
  'text-plaque',
  'memory-wall',
  'audio-player',
  'welcome-board',
  'decorative-object',
]);
export type SceneObjectType = z.infer<typeof SceneObjectTypeSchema>;

export const SceneObjectSchema = z.object({
  id: z.string().min(1, 'Object ID must not be empty'),
  type: SceneObjectTypeSchema,
  transform: TransformSchema,
  content: z.record(z.unknown()),
  order: z.number().int().optional(),
});
export type SceneObject = z.infer<typeof SceneObjectSchema>;

// Root Scene Data Schema
export const SceneDataSchema = z.object({
  schemaVersion: z.literal(1),
  template: z.object({
    slug: z.string().min(1),
    version: z.number().int().positive(),
  }),
  environment: EnvironmentConfigSchema,
  spawn: SpawnConfigSchema,
  objects: z.array(SceneObjectSchema).max(100, 'Maximum 100 objects per scene'),
  metadata: z.record(z.unknown()).optional(),
});
export type SceneData = z.infer<typeof SceneDataSchema>;

/**
 * Validates a scene object content based on its type
 */
export function validateObjectContent(type: SceneObjectType, content: unknown) {
  switch (type) {
    case 'photo-frame':
      return PhotoFrameContentSchema.safeParse(content);
    case 'text-plaque':
      return TextPlaqueContentSchema.safeParse(content);
    case 'memory-wall':
      return MemoryWallContentSchema.safeParse(content);
    case 'audio-player':
      return AudioPlayerContentSchema.safeParse(content);
    case 'welcome-board':
      return WelcomeBoardContentSchema.safeParse(content);
    case 'decorative-object':
      return DecorativeObjectContentSchema.safeParse(content);
    default:
      return { success: false, error: new Error(`Unknown object type: ${type}`) };
  }
}

/**
 * Validates full scene data against SceneDataSchema and checks object contents
 */
export function validateSceneData(data: unknown): {
  success: boolean;
  data?: SceneData;
  errors?: string[];
} {
  const rootResult = SceneDataSchema.safeParse(data);
  if (!rootResult.success) {
    return {
      success: false,
      errors: rootResult.error.errors.map(
        (err) => `${err.path.join('.')}: ${err.message}`
      ),
    };
  }

  const errors: string[] = [];
  const scene = rootResult.data;

  // Validate each object's content with its specific schema
  for (const obj of scene.objects) {
    const contentValidation = validateObjectContent(obj.type, obj.content);
    if (!contentValidation.success && 'error' in contentValidation) {
      if ('errors' in contentValidation.error) {
        for (const e of contentValidation.error.errors) {
          errors.push(`Object [${obj.id}] ${obj.type}.${e.path.join('.')}: ${e.message}`);
        }
      } else {
        errors.push(`Object [${obj.id}] content error: ${contentValidation.error.message}`);
      }
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: scene };
}

/**
 * Creates default initial scene data for a given template
 */
export function createDefaultScene(templateSlug: string, version = 1): SceneData {
  return {
    schemaVersion: 1,
    template: {
      slug: templateSlug,
      version,
    },
    environment: {
      lightingPreset: 'warm',
      background: 'warm-ivory',
      musicEnabled: false,
      ambientVolume: 0.5,
    },
    spawn: {
      position: [0, 0, 5],
      rotation: [0, 0, 0],
    },
    objects: [],
  };
}
