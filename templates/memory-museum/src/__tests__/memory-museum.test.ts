import { describe, it, expect } from 'vitest';
import {
  memoryMuseumTemplate,
  memoryMuseumMetadata,
  defaultMemoryMuseumScene,
  registerMemoryMuseumTemplate,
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
});
