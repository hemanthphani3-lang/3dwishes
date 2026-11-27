import { z } from 'zod';
import type { SceneData, SceneObjectType, Transform } from '@experience-platform/scene-schema';
import type { TemplateCategory, VisualStyle } from '@experience-platform/shared-types';

export interface EditorCapabilities {
  movable: boolean;
  rotatable: boolean;
  scalable: boolean;
  editableContent: boolean;
  minScale?: [number, number, number];
  maxScale?: [number, number, number];
}

export interface InteractionBehavior {
  isInspectable: boolean;
  hasAudio: boolean;
  interactionDistance: number;
  promptLabel?: string;
}

export interface SceneObjectDefinition<TContent = Record<string, unknown>> {
  type: SceneObjectType;
  displayName: string;
  description: string;
  schema: z.ZodType<TContent, z.ZodTypeDef, any>;
  createDefaultContent(): TContent;
  defaultTransform: Transform;
  editorCapabilities: EditorCapabilities;
  interactionBehavior: InteractionBehavior;
  validate(content: unknown): { success: boolean; data?: TContent; error?: string };
}

export interface TemplateMetadata {
  slug: string;
  name: string;
  description: string;
  category: TemplateCategory;
  visualStyle: VisualStyle;
  version: number;
  thumbnailPath?: string;
  maxObjects: number;
  maxVisitors: number;
  supportedObjectTypes: SceneObjectType[];
  defaultLighting: string;
}

export interface TemplateDefinition {
  metadata: TemplateMetadata;
  createDefaultScene(): SceneData;
  validateScene(scene: SceneData): { success: boolean; errors: string[] };
}

/**
 * Registry for 3D Scene Objects
 */
export class ObjectRegistry {
  private static instance: ObjectRegistry;
  private objects = new Map<SceneObjectType, SceneObjectDefinition>();

  private constructor() {}

  public static getInstance(): ObjectRegistry {
    if (!ObjectRegistry.instance) {
      ObjectRegistry.instance = new ObjectRegistry();
    }
    return ObjectRegistry.instance;
  }

  public register<T>(definition: SceneObjectDefinition<T>): void {
    if (this.objects.has(definition.type)) {
      throw new Error(`Object type "${definition.type}" is already registered.`);
    }
    this.objects.set(definition.type, definition as unknown as SceneObjectDefinition);
  }

  public get(type: SceneObjectType): SceneObjectDefinition | undefined {
    return this.objects.get(type);
  }

  public getAll(): SceneObjectDefinition[] {
    return Array.from(this.objects.values());
  }

  public has(type: SceneObjectType): boolean {
    return this.objects.has(type);
  }

  public clear(): void {
    this.objects.clear();
  }
}

/**
 * Registry for Environment Templates
 */
export class TemplateRegistry {
  private static instance: TemplateRegistry;
  private templates = new Map<string, TemplateDefinition>();

  private constructor() {}

  public static getInstance(): TemplateRegistry {
    if (!TemplateRegistry.instance) {
      TemplateRegistry.instance = new TemplateRegistry();
    }
    return TemplateRegistry.instance;
  }

  public register(template: TemplateDefinition): void {
    const key = `${template.metadata.slug}@v${template.metadata.version}`;
    if (this.templates.has(key)) {
      throw new Error(`Template "${key}" is already registered.`);
    }
    this.templates.set(key, template);
    // Also store latest version under bare slug if newer or not present
    this.templates.set(template.metadata.slug, template);
  }

  public get(slug: string, version?: number): TemplateDefinition | undefined {
    if (version !== undefined) {
      return this.templates.get(`${slug}@v${version}`);
    }
    return this.templates.get(slug);
  }

  public getAll(): TemplateDefinition[] {
    const seen = new Set<string>();
    const list: TemplateDefinition[] = [];
    for (const [key, val] of this.templates.entries()) {
      if (key.includes('@v') && !seen.has(val.metadata.slug)) {
        seen.add(val.metadata.slug);
        list.push(val);
      }
    }
    return list;
  }

  public clear(): void {
    this.templates.clear();
  }
}

export * from './factory';
export * from './environment';
export * from './migration';
