import { describe, it, expect, beforeEach } from 'vitest';
import { ObjectRegistry, TemplateRegistry } from '../index';
import { PhotoFrameContentSchema } from '@experience-platform/scene-schema';

describe('Template and Object Registries', () => {
  beforeEach(() => {
    ObjectRegistry.getInstance().clear();
    TemplateRegistry.getInstance().clear();
  });

  it('registers and retrieves a scene object definition', () => {
    const objectReg = ObjectRegistry.getInstance();
    objectReg.register({
      type: 'photo-frame',
      displayName: 'Photo Frame',
      description: 'Elegant photo frame mounted on wall',
      schema: PhotoFrameContentSchema,
      createDefaultContent: () => ({
        assetId: 'default-asset',
        caption: 'Untitled Memory',
        description: '',
        aspectRatio: 1,
        frameColor: '#3D352E',
      }),
      defaultTransform: {
        position: [0, 1.5, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      editorCapabilities: {
        movable: true,
        rotatable: true,
        scalable: true,
        editableContent: true,
      },
      interactionBehavior: {
        isInspectable: true,
        hasAudio: false,
        interactionDistance: 3.5,
        promptLabel: 'Inspect photograph',
      },
      validate: (content: unknown) => {
        const res = PhotoFrameContentSchema.safeParse(content);
        return res.success
          ? { success: true, data: res.data }
          : { success: false, error: res.error.message };
      },
    });

    expect(objectReg.has('photo-frame')).toBe(true);
    const def = objectReg.get('photo-frame');
    expect(def?.displayName).toBe('Photo Frame');
    expect(def?.interactionBehavior.isInspectable).toBe(true);
  });

  it('rejects duplicate object type registration', () => {
    const objectReg = ObjectRegistry.getInstance();
    const mockDef = {
      type: 'text-plaque' as const,
      displayName: 'Text Plaque',
      description: 'Plaque',
      schema: PhotoFrameContentSchema,
      createDefaultContent: () => ({ assetId: '', caption: '', description: '', aspectRatio: 1, frameColor: '' }),
      defaultTransform: { position: [0, 0, 0] as [number, number, number], rotation: [0, 0, 0] as [number, number, number], scale: [1, 1, 1] as [number, number, number] },
      editorCapabilities: { movable: true, rotatable: false, scalable: false, editableContent: true },
      interactionBehavior: { isInspectable: true, hasAudio: false, interactionDistance: 2 },
      validate: () => ({ success: true }),
    };

    objectReg.register(mockDef);
    expect(() => objectReg.register(mockDef)).toThrow(/already registered/);
  });

  it('registers and retrieves template definition', () => {
    const templateReg = TemplateRegistry.getInstance();
    const mockTemplate = {
      metadata: {
        slug: 'memory-museum',
        name: 'Memory Museum',
        description: 'Warm ivory architecture with elegant galleries',
        category: 'memorial' as const,
        visualStyle: 'classical-museum' as const,
        version: 1,
        maxObjects: 100,
        maxVisitors: 10,
        supportedObjectTypes: ['photo-frame' as const, 'text-plaque' as const],
        defaultLighting: 'warm',
      },
      createDefaultScene: () => ({
        schemaVersion: 1 as const,
        template: { slug: 'memory-museum', version: 1 },
        environment: { lightingPreset: 'warm' as const, background: 'warm-ivory' as const, musicEnabled: false, ambientVolume: 0.5 },
        spawn: { position: [0, 0, 5] as [number, number, number], rotation: [0, 0, 0] as [number, number, number] },
        objects: [],
      }),
      validateScene: () => ({ success: true, errors: [] }),
    };

    templateReg.register(mockTemplate);
    const retrieved = templateReg.get('memory-museum', 1);
    expect(retrieved).toBeDefined();
    expect(retrieved?.metadata.name).toBe('Memory Museum');
  });
});
