import type {
  TemplateDefinition,
  TemplateMetadata,
} from '@experience-platform/template-engine';
import {
  type SceneData,
  validateSceneData,
} from '@experience-platform/scene-schema';

export const memoryMuseumMetadata: TemplateMetadata = {
  slug: 'memory-museum',
  name: 'Memory Museum',
  description:
    'An elegant, warm ivory architectural sanctuary designed for celebrating personal milestones, memorializing relationships, and sharing moments.',
  category: 'memorial',
  visualStyle: 'classical-museum',
  version: 1,
  thumbnailPath: '/templates/memory-museum/thumbnail.webp',
  maxObjects: 100,
  maxVisitors: 10,
  defaultLighting: 'warm',
  supportedObjectTypes: [
    'photo-frame',
    'text-plaque',
    'memory-wall',
    'audio-player',
    'welcome-board',
    'decorative-object',
  ],
};

export const defaultMemoryMuseumScene: SceneData = {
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
      id: 'initial-welcome-board',
      type: 'welcome-board',
      transform: {
        position: [0, 1.5, 2],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        welcomeTitle: 'Welcome to Our Memory Museum',
        welcomeMessage:
          'Take a stroll through our shared memories. Walk up to frames and plaques to inspect them.',
        creatorSignature: 'The Creator',
      },
    },
  ],
};

export const memoryMuseumTemplate: TemplateDefinition = {
  metadata: memoryMuseumMetadata,
  createDefaultScene: () => JSON.parse(JSON.stringify(defaultMemoryMuseumScene)),
  validateScene: (scene: SceneData) => {
    const res = validateSceneData(scene);
    if (!res.success) {
      return { success: false, errors: res.errors || ['Validation failed'] };
    }
    return { success: true, errors: [] };
  },
};
