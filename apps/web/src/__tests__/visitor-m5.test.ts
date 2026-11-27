import { describe, it, expect, beforeEach } from 'vitest';
import { defaultMemoryMuseumScene } from '@experience-platform/template-memory-museum';
import type { SceneData, SceneObject } from '@experience-platform/scene-schema';
import { useStudioStore } from '../features/studio/useStudioStore';
import { useEngineStore } from '../stores/useEngineStore';

describe('Milestone 5 (M5) Visitor & Publishing Systems', () => {
  const sampleScene: SceneData = JSON.parse(JSON.stringify(defaultMemoryMuseumScene));

  beforeEach(() => {
    useStudioStore.getState().initStudio('test-exp-m5', 'Sanctuary of Light', sampleScene);
    useEngineStore.getState().resetEngineState();
  });

  describe('Studio Snapshot Rollback & Version Recovery', () => {
    it('restores previous version snapshot replacing current draft objects', () => {
      const state = useStudioStore.getState();
      expect(state.scene?.objects.length).toBeGreaterThan(0);

      // Modify the scene by clearing objects
      state.setScene({ ...sampleScene, objects: [] });
      expect(useStudioStore.getState().scene?.objects.length).toBe(0);

      // Simulate rollback response setting draft scene to v1 snapshot
      const v1Snapshot: SceneData = {
        ...sampleScene,
        environment: { ...sampleScene.environment, background: 'night-ambient' },
      };
      useStudioStore.getState().setScene(v1Snapshot);

      const restoredState = useStudioStore.getState();
      expect(restoredState.scene?.objects.length).toBe(sampleScene.objects.length);
      expect(restoredState.scene?.environment.background).toBe('night-ambient');
    });
  });

  describe('Visitor Engine Proximity & Interaction System', () => {
    it('tracks focused interactable exhibit when reticle targets object', () => {
      const engine = useEngineStore.getState();
      expect(engine.focusedInteractable).toBeNull();

      engine.setFocusedInteractable({
        id: 'photo-frame-florence',
        label: 'Summer Solstice in Florence',
        description: 'Golden hour light catching terracotta rooftops',
        distance: 2.1,
      });

      const updated = useEngineStore.getState();
      expect(updated.focusedInteractable?.id).toBe('photo-frame-florence');
      expect(updated.focusedInteractable?.distance).toBe(2.1);
    });

    it('records interaction event upon pressing [E] or clicking', () => {
      const target = {
        id: 'welcome-board-foyer',
        label: 'Dedication Monument',
        description: 'Welcome to this memory sanctuary',
        distance: 1.8,
      };

      useEngineStore.getState().recordInteraction(target);
      const state = useEngineStore.getState();

      expect(state.lastInteraction).not.toBeNull();
      expect(state.lastInteraction?.id).toBe('welcome-board-foyer');
      expect(state.lastInteraction?.label).toBe('Dedication Monument');

      useEngineStore.getState().clearLastInteraction();
      expect(useEngineStore.getState().lastInteraction).toBeNull();
    });

    it('toggles camera mode between first-person and third-person for visitors', () => {
      const initialMode = useEngineStore.getState().cameraMode;
      expect(initialMode).toBe('first-person');

      useEngineStore.getState().toggleCameraMode();
      expect(useEngineStore.getState().cameraMode).toBe('third-person');

      useEngineStore.getState().toggleCameraMode();
      expect(useEngineStore.getState().cameraMode).toBe('first-person');
    });
  });

  describe('Exhibit Inspection Data Formatting', () => {
    it('validates photo frame inspection fields', () => {
      const photoObj: SceneObject = {
        id: 'photo-1',
        type: 'photo-frame',
        transform: { position: [0, 1.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
        content: {
          assetId: 'asset-img-123',
          caption: 'Autumn in Kyoto',
          description: 'Crimson maple leaves falling quietly on stone lanterns.',
          year: '2023',
          aspectRatio: 1.333,
        },
      };

      expect(photoObj.type).toBe('photo-frame');
      expect((photoObj.content as any).caption).toBe('Autumn in Kyoto');
      expect((photoObj.content as any).year).toBe('2023');
    });

    it('validates text plaque inspection fields', () => {
      const plaqueObj: SceneObject = {
        id: 'plaque-1',
        type: 'text-plaque',
        transform: { position: [2, 1.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
        content: {
          title: 'A Life Remembered',
          body: 'We do not remember days, we remember moments.',
          author: 'Cesare Pavese',
          style: 'bronze',
        },
      };

      expect(plaqueObj.type).toBe('text-plaque');
      expect((plaqueObj.content as any).author).toBe('Cesare Pavese');
    });

    it('validates audio player exhibit fields', () => {
      const audioObj: SceneObject = {
        id: 'audio-1',
        type: 'audio-player',
        transform: { position: [-2, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
        content: {
          audioAssetId: 'audio-asset-1',
          trackTitle: 'Evening Rain in Venice',
          description: 'Ambient spatial acoustic recording of water lapping on gondolas.',
          autoPlay: false,
          spatialAudio: true,
          attenuationRange: 8.0,
        },
      };

      expect(audioObj.type).toBe('audio-player');
      expect((audioObj.content as any).spatialAudio).toBe(true);
      expect((audioObj.content as any).attenuationRange).toBe(8.0);
    });
  });

  describe('Invitation Code Client Format Validation', () => {
    it('validates MUSE-XXXXXX pattern for invitation codes', () => {
      const validCodes = ['MUSE-7K9P2Q', 'MUSE-A9F23E', 'MUSE-001122'];
      const invalidCodes = ['INVALID', '1234', 'MUSE-1', 'muse-lowercase'];

      for (const code of validCodes) {
        expect(code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{6}$/);
      }

      for (const code of invalidCodes) {
        expect(code.match(/^[A-Z0-9]{4}-[A-Z0-9]{6}$/)).toBeNull();
      }
    });
  });
});
