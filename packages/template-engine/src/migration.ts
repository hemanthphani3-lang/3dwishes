import {
  type SceneData,
  validateSceneData,
} from '@experience-platform/scene-schema';

export type MigrationHook = (rawScene: Record<string, unknown>) => Record<string, unknown>;

export interface MigrationResult {
  success: boolean;
  data?: SceneData;
  migrated: boolean;
  fromVersion?: number;
  toVersion: number;
  error?: string;
  warnings?: string[];
}

export class SceneMigrationEngine {
  private static instance: SceneMigrationEngine;
  private templateMigrationHooks = new Map<string, Map<number, MigrationHook>>();

  private constructor() {}

  public static getInstance(): SceneMigrationEngine {
    if (!SceneMigrationEngine.instance) {
      SceneMigrationEngine.instance = new SceneMigrationEngine();
    }
    return SceneMigrationEngine.instance;
  }

  /**
   * Register a template migration hook to upgrade from `fromVersion` to `fromVersion + 1`
   */
  public registerTemplateMigration(
    templateSlug: string,
    fromVersion: number,
    hook: MigrationHook
  ): void {
    if (!this.templateMigrationHooks.has(templateSlug)) {
      this.templateMigrationHooks.set(templateSlug, new Map());
    }
    this.templateMigrationHooks.get(templateSlug)!.set(fromVersion, hook);
  }

  /**
   * Migrates a raw scene object forward to the current schema and template version
   */
  public migrateScene(raw: unknown, targetSchemaVersion = 1): MigrationResult {
    if (!raw || typeof raw !== 'object') {
      return {
        success: false,
        migrated: false,
        toVersion: targetSchemaVersion,
        error: 'Scene data must be an object',
      };
    }

    let sceneObj = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>;
    const originalVersion = typeof sceneObj.schemaVersion === 'number' ? sceneObj.schemaVersion : 0;
    let wasMigrated = false;
    const warnings: string[] = [];

    // 1. Schema version upgrades
    if (originalVersion === 0) {
      // Legacy unversioned scene: backfill schemaVersion and defaults
      sceneObj.schemaVersion = 1;
      wasMigrated = true;
      warnings.push('Upgraded unversioned scene to schemaVersion 1');
    }

    // Ensure environment block exists
    if (!sceneObj.environment || typeof sceneObj.environment !== 'object') {
      sceneObj.environment = {
        lightingPreset: 'warm',
        background: 'warm-ivory',
        musicEnabled: false,
        ambientVolume: 0.5,
      };
      wasMigrated = true;
    }

    // Ensure spawn block exists
    if (!sceneObj.spawn || typeof sceneObj.spawn !== 'object') {
      sceneObj.spawn = {
        position: [0, 0, 5],
        rotation: [0, 0, 0],
      };
      wasMigrated = true;
    }

    // Ensure objects is an array
    if (!Array.isArray(sceneObj.objects)) {
      sceneObj.objects = [];
      wasMigrated = true;
    }

    // 2. Template-specific version migrations
    const templateMeta = sceneObj.template as { slug?: string; version?: number } | undefined;
    if (templateMeta && templateMeta.slug) {
      const hooks = this.templateMigrationHooks.get(templateMeta.slug);
      if (hooks) {
        let currentTemplateVersion = templateMeta.version || 1;
        while (hooks.has(currentTemplateVersion)) {
          const hook = hooks.get(currentTemplateVersion)!;
          sceneObj = hook(sceneObj);
          currentTemplateVersion++;
          templateMeta.version = currentTemplateVersion;
          wasMigrated = true;
          warnings.push(`Migrated template "${templateMeta.slug}" to v${currentTemplateVersion}`);
        }
      }
    }

    // 3. Final structural validation against current schema
    const validation = validateSceneData(sceneObj);
    if (!validation.success) {
      return {
        success: false,
        migrated: wasMigrated,
        fromVersion: originalVersion,
        toVersion: targetSchemaVersion,
        error: validation.errors?.join('; ') || 'Validation failed after migration',
        warnings,
      };
    }

    return {
      success: true,
      data: validation.data,
      migrated: wasMigrated,
      fromVersion: originalVersion,
      toVersion: targetSchemaVersion,
      warnings,
    };
  }

  public clear(): void {
    this.templateMigrationHooks.clear();
  }
}

export function migrateSceneData(raw: unknown, targetSchemaVersion = 1): MigrationResult {
  return SceneMigrationEngine.getInstance().migrateScene(raw, targetSchemaVersion);
}
