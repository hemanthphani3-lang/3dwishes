import {
  PhotoFrameContentSchema,
  TextPlaqueContentSchema,
  MemoryWallContentSchema,
  AudioPlayerContentSchema,
  WelcomeBoardContentSchema,
  DecorativeObjectContentSchema,
  type PhotoFrameContent,
  type TextPlaqueContent,
  type MemoryWallContent,
  type AudioPlayerContent,
  type WelcomeBoardContent,
  type DecorativeObjectContent,
  type SceneObject,
  type SceneObjectType,
} from '@experience-platform/scene-schema';
import {
  ObjectRegistry,
  type SceneObjectDefinition,
} from './index';

export const photoFrameDefinition: SceneObjectDefinition<PhotoFrameContent> = {
  type: 'photo-frame',
  displayName: 'Photo Frame',
  description: 'An archival, museum-grade picture frame for photographs and artworks with customizable matting and frame finish.',
  schema: PhotoFrameContentSchema,
  createDefaultContent: () => ({
    assetId: 'placeholder-photo',
    assetUrl: '',
    mediaType: 'image',
    caption: 'Cherished Moment',
    description: 'A preserved moment in time, curated for this collection.',
    aspectRatio: 1.333,
    frameColor: '#3D352E',
  }),
  defaultTransform: {
    position: [0, 1.8, -4.9],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  },
  editorCapabilities: {
    movable: true,
    rotatable: true,
    scalable: true,
    editableContent: true,
    minScale: [0.5, 0.5, 0.5],
    maxScale: [3, 3, 3],
  },
  interactionBehavior: {
    isInspectable: true,
    hasAudio: false,
    interactionDistance: 3.5,
    promptLabel: 'Inspect Photograph',
  },
  validate: (content: unknown) => {
    const res = PhotoFrameContentSchema.safeParse(content);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error.message };
  },
};

export const textPlaqueDefinition: SceneObjectDefinition<TextPlaqueContent> = {
  type: 'text-plaque',
  displayName: 'Text Plaque',
  description: 'A sculpted gallery wall plaque for inscriptions, stories, poetry, and historical notes.',
  schema: TextPlaqueContentSchema,
  createDefaultContent: () => ({
    title: 'Dedication Plaque',
    body: 'Written in memory of unforgettable shared experiences and timeless bonds.',
    style: 'bronze',
  }),
  defaultTransform: {
    position: [0, 1.5, -4.9],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  },
  editorCapabilities: {
    movable: true,
    rotatable: true,
    scalable: true,
    editableContent: true,
    minScale: [0.5, 0.5, 0.5],
    maxScale: [2.5, 2.5, 2.5],
  },
  interactionBehavior: {
    isInspectable: true,
    hasAudio: false,
    interactionDistance: 3.0,
    promptLabel: 'Read Inscription',
  },
  validate: (content: unknown) => {
    const res = TextPlaqueContentSchema.safeParse(content);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error.message };
  },
};

export const memoryWallDefinition: SceneObjectDefinition<MemoryWallContent> = {
  type: 'memory-wall',
  displayName: 'Memory Wall',
  description: 'A curated multi-photo montage arrangement across a gallery section.',
  schema: MemoryWallContentSchema,
  createDefaultContent: () => ({
    wallTitle: 'Chronicle of Memories',
    photoAssetIds: ['placeholder-photo-1', 'placeholder-photo-2', 'placeholder-photo-3', 'placeholder-photo-4'],
    layout: 'grid-2x2',
  }),
  defaultTransform: {
    position: [0, 2.0, -4.9],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  },
  editorCapabilities: {
    movable: true,
    rotatable: true,
    scalable: true,
    editableContent: true,
    minScale: [0.8, 0.8, 0.8],
    maxScale: [2.5, 2.5, 2.5],
  },
  interactionBehavior: {
    isInspectable: true,
    hasAudio: false,
    interactionDistance: 4.0,
    promptLabel: 'View Memory Wall',
  },
  validate: (content: unknown) => {
    const res = MemoryWallContentSchema.safeParse(content);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error.message };
  },
};

export const audioPlayerDefinition: SceneObjectDefinition<AudioPlayerContent> = {
  type: 'audio-player',
  displayName: 'Antique Music Recorder / Audio Station',
  description: 'An acoustic sanctuary station or vintage phonograph playing voice notes and ambient recordings.',
  schema: AudioPlayerContentSchema,
  createDefaultContent: () => ({
    audioAssetId: 'placeholder-audio',
    audioUrl: '',
    label: 'Voice Note / Reflection',
    autoPlay: false,
    loop: false,
    attenuationRange: 12,
  }),
  defaultTransform: {
    position: [0, 0, -3],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  },
  editorCapabilities: {
    movable: true,
    rotatable: true,
    scalable: true,
    editableContent: true,
    minScale: [0.7, 0.7, 0.7],
    maxScale: [2.0, 2.0, 2.0],
  },
  interactionBehavior: {
    isInspectable: true,
    hasAudio: true,
    interactionDistance: 3.0,
    promptLabel: 'Listen to Reflection',
  },
  validate: (content: unknown) => {
    const res = AudioPlayerContentSchema.safeParse(content);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error.message };
  },
};

export const welcomeBoardDefinition: SceneObjectDefinition<WelcomeBoardContent> = {
  type: 'welcome-board',
  displayName: 'Welcome Monument',
  description: 'An architectural freestanding entrance board greeting visitors as they enter.',
  schema: WelcomeBoardContentSchema,
  createDefaultContent: () => ({
    welcomeTitle: 'Welcome to Our Sanctuary',
    welcomeMessage: 'Step through these halls to explore cherished memories, reflections, and stories.',
    creatorSignature: 'The Host',
  }),
  defaultTransform: {
    position: [0, 0, 2.5],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  },
  editorCapabilities: {
    movable: true,
    rotatable: true,
    scalable: true,
    editableContent: true,
    minScale: [0.8, 0.8, 0.8],
    maxScale: [2.0, 2.0, 2.0],
  },
  interactionBehavior: {
    isInspectable: true,
    hasAudio: false,
    interactionDistance: 3.5,
    promptLabel: 'Read Welcome Monument',
  },
  validate: (content: unknown) => {
    const res = WelcomeBoardContentSchema.safeParse(content);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error.message };
  },
};

export const decorativeObjectDefinition: SceneObjectDefinition<DecorativeObjectContent> = {
  type: 'decorative-object',
  displayName: 'Architectural Decoration',
  description: 'Classical pedestals, marble busts, benches, stanchions, and brass arches.',
  schema: DecorativeObjectContentSchema,
  createDefaultContent: () => ({
    presetModel: 'sculpture-bust',
    materialFinish: 'marble',
  }),
  defaultTransform: {
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  },
  editorCapabilities: {
    movable: true,
    rotatable: true,
    scalable: true,
    editableContent: true,
    minScale: [0.5, 0.5, 0.5],
    maxScale: [3.0, 3.0, 3.0],
  },
  interactionBehavior: {
    isInspectable: false,
    hasAudio: false,
    interactionDistance: 0,
  },
  validate: (content: unknown) => {
    const res = DecorativeObjectContentSchema.safeParse(content);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error.message };
  },
};

export const ALL_STANDARD_OBJECT_DEFINITIONS: SceneObjectDefinition<any>[] = [
  photoFrameDefinition,
  textPlaqueDefinition,
  memoryWallDefinition,
  audioPlayerDefinition,
  welcomeBoardDefinition,
  decorativeObjectDefinition,
];

/**
 * Registers all standard Memory Museum scene object definitions into the registry.
 */
export function registerDefaultObjectDefinitions(registry = ObjectRegistry.getInstance()): void {
  for (const def of ALL_STANDARD_OBJECT_DEFINITIONS) {
    if (!registry.has(def.type)) {
      registry.register(def);
    }
  }
}

/**
 * SceneObjectFactory helper
 */
export class SceneObjectFactory {
  public static createDefaultObject(type: SceneObjectType, id?: string): SceneObject {
    const registry = ObjectRegistry.getInstance();
    registerDefaultObjectDefinitions(registry);
    const def = registry.get(type);
    if (!def) {
      throw new Error(`Cannot create scene object of unregistered type "${type}"`);
    }

    return {
      id: id || `obj-${type}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type,
      transform: JSON.parse(JSON.stringify(def.defaultTransform)),
      content: def.createDefaultContent() as Record<string, unknown>,
    };
  }

  public static validateObject(object: SceneObject): { success: boolean; error?: string } {
    const registry = ObjectRegistry.getInstance();
    registerDefaultObjectDefinitions(registry);
    const def = registry.get(object.type);
    if (!def) {
      return { success: false, error: `Unregistered scene object type: "${object.type}"` };
    }
    const result = def.validate(object.content);
    return { success: result.success, error: result.error };
  }
}
