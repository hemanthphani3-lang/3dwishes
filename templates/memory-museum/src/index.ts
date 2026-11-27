import {
  TemplateRegistry,
  type TemplateDefinition,
  type TemplateMetadata,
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
    position: [0, 0, 7],
    rotation: [0, 0, 0],
  },
  objects: [
    {
      id: 'initial-welcome-board',
      type: 'welcome-board',
      transform: {
        position: [0, 0, 3.5],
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
    {
      id: 'entrance-bench-left',
      type: 'decorative-object',
      transform: {
        position: [-4.5, 0, 4.5],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'bench',
        materialFinish: 'dark-wood',
      },
    },
    {
      id: 'entrance-bench-right',
      type: 'decorative-object',
      transform: {
        position: [4.5, 0, 4.5],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'bench',
        materialFinish: 'dark-wood',
      },
    },
    {
      id: 'north-pedestal',
      type: 'decorative-object',
      transform: {
        position: [0, 0, -18],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'sculpture-bust',
        materialFinish: 'marble',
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

export function registerMemoryMuseumTemplate(registry = TemplateRegistry.getInstance()): void {
  if (!registry.get(memoryMuseumMetadata.slug, memoryMuseumMetadata.version)) {
    registry.register(memoryMuseumTemplate);
  }
}

/**
 * Architectural specification for the Memory Museum 3D environment
 */
export const MUSEUM_ARCHITECTURE = {
  dimensions: {
    width: 20, // X: -10 to +10
    length: 32, // Z: -20 to +12
    height: 6.5,
  },
  walls: {
    north: { z: -20, normal: [0, 0, 1] },
    south: { z: 12, normal: [0, 0, -1] },
    west: { x: -10, normal: [1, 0, 0] },
    east: { x: 10, normal: [-1, 0, 0] },
  },
  columns: [
    { x: -4, z: -14 },
    { x: 4, z: -14 },
    { x: -4, z: -8 },
    { x: 4, z: -8 },
    { x: -4, z: -2 },
    { x: 4, z: -2 },
  ],
  palette: {
    wallColor: '#F7F4EE',
    trimColor: '#E6DEC8',
    floorColor: '#EFEAE1',
    ceilingColor: '#FAF8F5',
    wainscotColor: '#E8E1D3',
    columnColor: '#EDE7DC',
    metalAccent: '#C8A97E',
  },
} as const;

export * from './models/MuseumMaterials';
export * from './scenes/FullMuseumScene';

