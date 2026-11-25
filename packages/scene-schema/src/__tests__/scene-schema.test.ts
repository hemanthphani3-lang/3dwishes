import { describe, it, expect } from 'vitest';
import {
  validateSceneData,
  createDefaultScene,
  SceneDataSchema,
  PhotoFrameContentSchema,
} from '../index';

describe('Scene Schema Validation', () => {
  it('creates a valid default scene', () => {
    const defaultScene = createDefaultScene('memory-museum', 1);
    const result = validateSceneData(defaultScene);
    expect(result.success).toBe(true);
    expect(result.data?.template.slug).toBe('memory-museum');
    expect(result.data?.schemaVersion).toBe(1);
    expect(result.data?.objects).toHaveLength(0);
  });

  it('validates a scene with photo-frame and text-plaque objects', () => {
    const sampleScene = {
      schemaVersion: 1,
      template: {
        slug: 'memory-museum',
        version: 1,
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
      objects: [
        {
          id: 'obj-photo-1',
          type: 'photo-frame',
          transform: {
            position: [2, 1.5, -4],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
          },
          content: {
            assetId: 'asset-uuid-1',
            caption: 'Summer Holiday',
            description: 'A great day at the beach.',
          },
        },
        {
          id: 'obj-plaque-1',
          type: 'text-plaque',
          transform: {
            position: [-2, 1.5, -4],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
          },
          content: {
            title: 'Welcome to Our Museum',
            body: 'Cherished memories shared with loved ones.',
            style: 'bronze',
          },
        },
      ],
    };

    const validation = validateSceneData(sampleScene);
    expect(validation.success).toBe(true);
    expect(validation.data?.objects).toHaveLength(2);
  });

  it('rejects an invalid photo-frame missing assetId', () => {
    const invalidScene = {
      schemaVersion: 1,
      template: { slug: 'memory-museum', version: 1 },
      environment: { lightingPreset: 'warm', background: 'warm-ivory' },
      spawn: { position: [0, 0, 0], rotation: [0, 0, 0] },
      objects: [
        {
          id: 'obj-bad-1',
          type: 'photo-frame',
          transform: { position: [0, 0, 0], rotation: [0, 0, 0] },
          content: {
            caption: 'Missing assetId',
          },
        },
      ],
    };

    const validation = validateSceneData(invalidScene);
    expect(validation.success).toBe(false);
    expect(validation.errors).toBeDefined();
    expect(validation.errors?.some((e) => e.includes('Asset ID is required'))).toBe(true);
  });

  it('rejects unsupported schema version', () => {
    const invalidScene = {
      schemaVersion: 2,
      template: { slug: 'memory-museum', version: 1 },
      environment: {},
      spawn: { position: [0, 0, 0], rotation: [0, 0, 0] },
      objects: [],
    };

    const result = SceneDataSchema.safeParse(invalidScene);
    expect(result.success).toBe(false);
  });

  it('enforces caption character limits on photo-frame', () => {
    const longCaption = 'A'.repeat(150);
    const result = PhotoFrameContentSchema.safeParse({
      assetId: 'valid-id',
      caption: longCaption,
    });
    expect(result.success).toBe(false);
  });
});
