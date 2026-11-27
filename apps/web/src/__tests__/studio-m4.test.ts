import { describe, it, expect, beforeEach } from 'vitest';
import { defaultMemoryMuseumScene } from '@experience-platform/template-memory-museum';
import type { SceneData } from '@experience-platform/scene-schema';
import { useStudioStore } from '../features/studio/useStudioStore';
import { useHistoryStore } from '../features/studio/useHistoryStore';

describe('Creator Studio & Ingestion Engine (M4)', () => {
  const sampleScene: SceneData = JSON.parse(JSON.stringify(defaultMemoryMuseumScene));

  beforeEach(() => {
    useHistoryStore.getState().clear();
    useStudioStore.getState().initStudio('test-exp-123', 'Memorial Gallery', sampleScene);
  });

  describe('useHistoryStore (Undo / Redo Stack)', () => {
    it('pushes snapshots and supports undo/redo flow', () => {
      const history = useHistoryStore.getState();
      const scene1: SceneData = { ...sampleScene, objects: [] };
      const scene2: SceneData = {
        ...sampleScene,
        objects: [sampleScene.objects[0]!],
      };

      history.pushSnapshot(scene1);
      expect(useHistoryStore.getState().past.length).toBe(1);

      // Undo reverts to scene1
      const undone = history.undo(scene2);
      expect(undone).not.toBeNull();
      expect(undone?.objects.length).toBe(0);
      expect(useHistoryStore.getState().future.length).toBe(1);

      // Redo restores scene2
      const redone = history.redo(scene1);
      expect(redone).not.toBeNull();
      expect(redone?.objects.length).toBe(1);
    });

    it('clears future stack when a new action is pushed', () => {
      const history = useHistoryStore.getState();
      const scene1: SceneData = { ...sampleScene, objects: [] };
      history.pushSnapshot(scene1);

      history.undo(sampleScene);
      expect(useHistoryStore.getState().future.length).toBe(1);

      // New action
      history.pushSnapshot(sampleScene);
      expect(useHistoryStore.getState().future.length).toBe(0);
    });
  });

  describe('useStudioStore (Scene & Object Mutations)', () => {
    it('initializes studio state cleanly', () => {
      const state = useStudioStore.getState();
      expect(state.experienceId).toBe('test-exp-123');
      expect(state.experienceTitle).toBe('Memorial Gallery');
      expect(state.scene?.objects.length).toBe(sampleScene.objects.length);
      expect(state.saveStatus).toBe('saved');
    });

    it('spawns a new object from library and switches to inspector', () => {
      const initialCount = useStudioStore.getState().scene?.objects.length || 0;
      const newObj = useStudioStore.getState().addObject('photo-frame', {
        position: [1, 2, 3],
      });

      expect(newObj).not.toBeNull();
      expect(newObj?.type).toBe('photo-frame');
      expect(newObj?.transform.position).toEqual([1, 2, 3]);

      const state = useStudioStore.getState();
      expect(state.scene?.objects.length).toBe(initialCount + 1);
      expect(state.selectedObjectId).toBe(newObj?.id);
      expect(state.activeTab).toBe('inspector');
      expect(state.saveStatus).toBe('unsaved');
    });

    it('updates object transform coordinates accurately', () => {
      const firstObj = useStudioStore.getState().scene!.objects[0]!;
      useStudioStore.getState().updateObjectTransform(firstObj.id, {
        position: [2.5, 1.8, -4.2],
        rotation: [0, 1.57, 0],
        scale: [1.2, 1.2, 1.2],
      });

      const updated = useStudioStore
        .getState()
        .scene?.objects.find((o) => o.id === firstObj.id);

      expect(updated?.transform.position).toEqual([2.5, 1.8, -4.2]);
      expect(updated?.transform.rotation).toEqual([0, 1.57, 0]);
      expect(updated?.transform.scale).toEqual([1.2, 1.2, 1.2]);
      expect(useStudioStore.getState().saveStatus).toBe('unsaved');
    });

    it('updates object content properties', () => {
      const firstObj = useStudioStore.getState().scene!.objects[0]!;
      useStudioStore.getState().updateObjectContent(firstObj.id, {
        caption: 'Summer Holiday In Nice',
        frameColor: '#D4AF37',
      });

      const updated = useStudioStore
        .getState()
        .scene?.objects.find((o) => o.id === firstObj.id);

      expect((updated?.content as any).caption).toBe('Summer Holiday In Nice');
      expect((updated?.content as any).frameColor).toBe('#D4AF37');
    });

    it('duplicates an existing object with offset coordinates and distinct ID', () => {
      const firstObj = useStudioStore.getState().scene!.objects[0]!;
      const initialLength = useStudioStore.getState().scene!.objects.length;

      const clone = useStudioStore.getState().duplicateObject(firstObj.id);
      expect(clone).not.toBeNull();
      expect(clone?.id).not.toBe(firstObj.id);
      expect(clone?.transform.position[0]).toBe(firstObj.transform.position[0] + 0.5);

      const state = useStudioStore.getState();
      expect(state.scene?.objects.length).toBe(initialLength + 1);
      expect(state.selectedObjectId).toBe(clone?.id);
    });

    it('deletes an object and clears selection if active', () => {
      const firstObj = useStudioStore.getState().scene!.objects[0]!;
      useStudioStore.getState().selectObject(firstObj.id);
      expect(useStudioStore.getState().selectedObjectId).toBe(firstObj.id);

      useStudioStore.getState().deleteObject(firstObj.id);

      const state = useStudioStore.getState();
      expect(state.selectedObjectId).toBeNull();
      expect(state.scene?.objects.some((o) => o.id === firstObj.id)).toBe(false);
    });

    it('toggles gizmo modes and snapping parameters', () => {
      const store = useStudioStore.getState();

      store.setGizmoMode('rotate');
      expect(useStudioStore.getState().gizmoMode).toBe('rotate');

      store.setGizmoMode('scale');
      expect(useStudioStore.getState().gizmoMode).toBe('scale');

      store.setGridSnap(1.0);
      expect(useStudioStore.getState().gridSnap).toBe(1.0);

      store.setRotationSnap(45);
      expect(useStudioStore.getState().rotationSnap).toBe(45);
    });

    it('updates lighting preset and background atmosphere', () => {
      useStudioStore.getState().setLightingPreset('candlelight');
      expect(useStudioStore.getState().scene?.environment.lightingPreset).toBe('candlelight');

      useStudioStore.getState().setBackground('night-ambient');
      expect(useStudioStore.getState().scene?.environment.background).toBe('night-ambient');
    });

    it('performs full undo and redo of studio actions', () => {
      const initialCount = useStudioStore.getState().scene!.objects.length;

      // Action 1: Add object
      useStudioStore.getState().addObject('photo-frame');
      expect(useStudioStore.getState().scene!.objects.length).toBe(initialCount + 1);
      expect(useStudioStore.getState().canUndo()).toBe(true);

      // Undo Action 1
      useStudioStore.getState().undo();
      expect(useStudioStore.getState().scene!.objects.length).toBe(initialCount);
      expect(useStudioStore.getState().canRedo()).toBe(true);

      // Redo Action 1
      useStudioStore.getState().redo();
      expect(useStudioStore.getState().scene!.objects.length).toBe(initialCount + 1);
    });
  });
});
