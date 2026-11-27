import { describe, it, expect, beforeEach } from 'vitest';
import {
  SceneMigrationEngine,
  migrateSceneData,
  SceneObjectFactory,
  registerDefaultObjectDefinitions,
  ObjectRegistry,
} from '../index';

describe('Scene Migration & Factory Engine', () => {
  beforeEach(() => {
    SceneMigrationEngine.getInstance().clear();
    ObjectRegistry.getInstance().clear();
    registerDefaultObjectDefinitions();
  });

  it('migrates legacy unversioned scene and backfills environment and spawn', () => {
    const rawLegacyScene = {
      template: { slug: 'memory-museum', version: 1 },
      objects: [],
    };

    const res = migrateSceneData(rawLegacyScene);
    expect(res.success).toBe(true);
    expect(res.migrated).toBe(true);
    expect(res.data?.schemaVersion).toBe(1);
    expect(res.data?.environment.lightingPreset).toBe('warm');
    expect(res.data?.spawn.position).toEqual([0, 0, 5]);
  });

  it('executes registered template version migration hooks', () => {
    const engine = SceneMigrationEngine.getInstance();
    engine.registerTemplateMigration('memory-museum', 1, (scene) => {
      // simulate upgrading custom metadata or objects
      return {
        ...scene,
        metadata: { upgradedFromV1: true },
      };
    });

    const rawScene = {
      schemaVersion: 1,
      template: { slug: 'memory-museum', version: 1 },
      environment: { lightingPreset: 'gallery', background: 'gallery-white', musicEnabled: false, ambientVolume: 0.5 },
      spawn: { position: [0, 0, 5], rotation: [0, 0, 0] },
      objects: [],
    };

    const res = engine.migrateScene(rawScene);
    expect(res.success).toBe(true);
    expect(res.migrated).toBe(true);
    expect(res.data?.template.version).toBe(2);
    expect(res.data?.metadata?.upgradedFromV1).toBe(true);
  });

  it('creates and validates default objects for all 6 object types', () => {
    const types = [
      'photo-frame',
      'text-plaque',
      'memory-wall',
      'audio-player',
      'welcome-board',
      'decorative-object',
    ] as const;

    for (const type of types) {
      const obj = SceneObjectFactory.createDefaultObject(type);
      expect(obj.id).toBeDefined();
      expect(obj.type).toBe(type);
      expect(obj.transform.position).toBeDefined();
      expect(obj.content).toBeDefined();

      const validation = SceneObjectFactory.validateObject(obj);
      expect(validation.success).toBe(true);
    }
  });

  it('detects invalid object content during validation', () => {
    const invalidObj = SceneObjectFactory.createDefaultObject('photo-frame');
    invalidObj.content = { assetId: '', caption: 'x'.repeat(200) }; // empty assetId and caption > 120

    const validation = SceneObjectFactory.validateObject(invalidObj);
    expect(validation.success).toBe(false);
    expect(validation.error).toBeDefined();
  });
});
