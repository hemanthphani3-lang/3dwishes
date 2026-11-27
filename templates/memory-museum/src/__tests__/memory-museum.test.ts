import { describe, it, expect } from 'vitest';
import {
  memoryMuseumTemplate,
  memoryMuseumMetadata,
  defaultMemoryMuseumScene,
  registerMemoryMuseumTemplate,
  MUSEUM_MATERIALS,
  MUSEUM_ZONES,
  fullMuseumFlagshipScene,
} from '../index';
import { TemplateRegistry } from '@experience-platform/template-engine';
import { validateSceneData } from '@experience-platform/scene-schema';

describe('Memory Museum Template', () => {
  it('has valid metadata conforming to PRD specifications', () => {
    expect(memoryMuseumMetadata.slug).toBe('memory-museum');
    expect(memoryMuseumMetadata.version).toBe(1);
    expect(memoryMuseumMetadata.maxVisitors).toBe(10);
    expect(memoryMuseumMetadata.supportedObjectTypes).toContain('photo-frame');
    expect(memoryMuseumMetadata.supportedObjectTypes).toContain('welcome-board');
    expect(memoryMuseumMetadata.supportedObjectTypes).toContain('text-plaque');
    expect(memoryMuseumMetadata.supportedObjectTypes).toContain('memory-wall');
    expect(memoryMuseumMetadata.supportedObjectTypes).toContain('audio-player');
    expect(memoryMuseumMetadata.supportedObjectTypes).toContain('decorative-object');
  });

  it('produces a default scene that passes strict scene-schema validation', () => {
    expect(defaultMemoryMuseumScene.schemaVersion).toBe(1);
    const scene = memoryMuseumTemplate.createDefaultScene();
    const result = validateSceneData(scene);
    expect(result.success).toBe(true);
    expect(result.data?.template.slug).toBe('memory-museum');
  });

  it('validates scene using template validation method', () => {
    const scene = memoryMuseumTemplate.createDefaultScene();
    const validation = memoryMuseumTemplate.validateScene(scene);
    expect(validation.success).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });

  it('registers template into TemplateRegistry', () => {
    registerMemoryMuseumTemplate();
    const retrieved = TemplateRegistry.getInstance().get('memory-museum', 1);
    expect(retrieved).toBeDefined();
    expect(retrieved?.metadata.name).toBe('Memory Museum');
  });

  describe('Architectural Materials & Thematic Zones (Milestone 9)', () => {
    it('defines valid warm ivory and classical materials with physical properties', () => {
      expect(MUSEUM_MATERIALS.limestoneWall.color).toBe('#F8F5EE');
      expect(MUSEUM_MATERIALS.limestoneWall.roughness).toBeGreaterThan(0.7);

      expect(MUSEUM_MATERIALS.travertineFloor.roughness).toBeLessThan(0.5);
      expect(MUSEUM_MATERIALS.travertineFloor.metalness).toBeGreaterThan(0.01);

      expect(MUSEUM_MATERIALS.brushedBronze.metalness).toBeGreaterThan(0.8);
      expect(MUSEUM_MATERIALS.sconceLantern.emissive).toBeDefined();
      expect(MUSEUM_MATERIALS.daisMarble.color).toBe('#F2EDE4');
    });

    it('defines the 4 key thematic zones of the Memory Museum', () => {
      expect(MUSEUM_ZONES).toHaveLength(4);
      const zoneIds = MUSEUM_ZONES.map((z) => z.id);
      expect(zoneIds).toContain('foyer');
      expect(zoneIds).toContain('east-gallery');
      expect(zoneIds).toContain('west-gallery');
      expect(zoneIds).toContain('north-atrium');
    });

    it('validates that the flagship curated scene satisfies all schema requirements', () => {
      const result = validateSceneData(fullMuseumFlagshipScene);
      expect(result.success).toBe(true);
      expect(result.data?.objects.length).toBeGreaterThanOrEqual(14);

      // Verify Welcome Board exists at foyer
      const welcome = result.data?.objects.find((o) => o.type === 'welcome-board');
      expect(welcome).toBeDefined();

      // Verify East Gallery photo frames exist
      const eastPhotos = result.data?.objects.filter(
        (o) => o.type === 'photo-frame' && o.transform.position[0] > 0
      );
      expect(eastPhotos?.length).toBeGreaterThanOrEqual(3);

      // Verify West Gallery photo frames exist
      const westPhotos = result.data?.objects.filter(
        (o) => o.type === 'photo-frame' && o.transform.position[0] < 0
      );
      expect(westPhotos?.length).toBeGreaterThanOrEqual(3);

      // Verify North Sanctuary exhibits
      const memoryWall = result.data?.objects.find((o) => o.type === 'memory-wall');
      expect(memoryWall).toBeDefined();

      const audioStation = result.data?.objects.find((o) => o.type === 'audio-player');
      expect(audioStation).toBeDefined();
    });
  });
});
