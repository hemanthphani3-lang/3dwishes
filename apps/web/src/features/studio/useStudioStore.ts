import { create } from 'zustand';
import type {
  SceneData,
  SceneObject,
  SceneObjectType,
  Transform,
  LightingPreset,
  BackgroundPreset,
} from '@experience-platform/scene-schema';
import { SceneObjectFactory } from '@experience-platform/template-engine';
import { useHistoryStore } from './useHistoryStore';
import type {
  StudioState,
  GizmoMode,
  StudioSidebarTab,
  SaveStatus,
  StudioAssetItem,
} from './studioTypes';

export const useStudioStore = create<StudioState>((set, get) => ({
  experienceId: null,
  experienceTitle: '',
  templateSlug: 'memory-museum',

  scene: null,
  selectedObjectId: null,

  gizmoMode: 'translate',
  gridSnap: 0.5,
  rotationSnap: 15,
  isDraggingGizmo: false,
  isPreviewMode: false,
  studioNavMode: 'avatar',

  activeTab: 'library',
  isSidebarOpen: true,

  saveStatus: 'idle',
  lastSavedAt: null,
  saveErrorMessage: null,

  assets: [],
  isLoadingAssets: false,

  initStudio: (experienceId: string, title: string, scene: SceneData) => {
    useHistoryStore.getState().clear();
    set({
      experienceId,
      experienceTitle: title,
      templateSlug: scene.template.slug,
      scene: JSON.parse(JSON.stringify(scene)),
      selectedObjectId: null,
      studioNavMode: 'avatar',
      saveStatus: 'saved',
      lastSavedAt: new Date().toLocaleTimeString(),
      saveErrorMessage: null,
    });
  },

  setScene: (newScene: SceneData, recordHistory = true) => {
    const current = get().scene;
    if (recordHistory && current) {
      useHistoryStore.getState().pushSnapshot(current);
    }
    set({
      scene: JSON.parse(JSON.stringify(newScene)),
      saveStatus: 'unsaved',
    });
  },

  selectObject: (id: string | null) => {
    set((state) => {
      // If selecting an object and currently on library tab, switch to inspector
      const nextTab = id && state.activeTab === 'library' ? 'inspector' : state.activeTab;
      return {
        selectedObjectId: id,
        activeTab: nextTab,
        isSidebarOpen: true,
      };
    });
  },

  setGizmoMode: (mode: GizmoMode) => set({ gizmoMode: mode }),
  setGridSnap: (gridSnap: number) => set({ gridSnap }),
  setRotationSnap: (rotationSnap: number) => set({ rotationSnap }),
  setIsDraggingGizmo: (isDraggingGizmo: boolean) => set({ isDraggingGizmo }),
  setIsPreviewMode: (isPreviewMode: boolean) => set({ isPreviewMode }),
  setStudioNavMode: (studioNavMode: 'avatar' | 'orbit') => set({ studioNavMode }),
  setActiveTab: (activeTab: StudioSidebarTab) => set({ activeTab, isSidebarOpen: true }),
  toggleSidebar: (open?: boolean) =>
    set((state) => ({ isSidebarOpen: open !== undefined ? open : !state.isSidebarOpen })),

  addObject: (type: SceneObjectType, customTransform?: Partial<Transform>) => {
    const { scene } = get();
    if (!scene) return null;

    // Check maximum objects constraint (limit 30)
    if (scene.objects.length >= 30) {
      return null;
    }

    // Push snapshot before mutating
    useHistoryStore.getState().pushSnapshot(scene);

    const newObj = SceneObjectFactory.createDefaultObject(type);
    if (customTransform) {
      if (customTransform.position) newObj.transform.position = [customTransform.position[0], customTransform.position[1], customTransform.position[2]];
      if (customTransform.rotation) newObj.transform.rotation = [customTransform.rotation[0], customTransform.rotation[1], customTransform.rotation[2]];
      if (customTransform.scale) newObj.transform.scale = [customTransform.scale[0], customTransform.scale[1], customTransform.scale[2]];
    }

    const updatedScene: SceneData = {
      ...scene,
      objects: [...scene.objects, newObj],
    };

    set({
      scene: updatedScene,
      selectedObjectId: newObj.id,
      activeTab: 'inspector',
      isSidebarOpen: true,
      saveStatus: 'unsaved',
    });

    return newObj;
  },

  updateObjectTransform: (id: string, transform: Partial<Transform>, commitHistory = false) => {
    const { scene } = get();
    if (!scene) return;

    if (commitHistory) {
      useHistoryStore.getState().pushSnapshot(scene);
    }

    const updatedObjects = scene.objects.map((obj) => {
      if (obj.id !== id) return obj;
      return {
        ...obj,
        transform: {
          position: transform.position
            ? ([transform.position[0], transform.position[1], transform.position[2]] as [number, number, number])
            : obj.transform.position,
          rotation: transform.rotation
            ? ([transform.rotation[0], transform.rotation[1], transform.rotation[2]] as [number, number, number])
            : obj.transform.rotation,
          scale: transform.scale
            ? ([transform.scale[0], transform.scale[1], transform.scale[2]] as [number, number, number])
            : obj.transform.scale,
        },
      };
    });

    set({
      scene: { ...scene, objects: updatedObjects },
      saveStatus: 'unsaved',
    });
  },

  updateObjectContent: (id: string, contentUpdates: Partial<Record<string, unknown>>) => {
    const { scene } = get();
    if (!scene) return;

    useHistoryStore.getState().pushSnapshot(scene);

    const updatedObjects = scene.objects.map((obj) => {
      if (obj.id !== id) return obj;
      return {
        ...obj,
        content: {
          ...obj.content,
          ...contentUpdates,
        },
      };
    });

    set({
      scene: { ...scene, objects: updatedObjects },
      saveStatus: 'unsaved',
    });
  },

  deleteObject: (id: string) => {
    const { scene, selectedObjectId } = get();
    if (!scene) return;

    useHistoryStore.getState().pushSnapshot(scene);

    const updatedObjects = scene.objects.filter((obj) => obj.id !== id);
    set({
      scene: { ...scene, objects: updatedObjects },
      selectedObjectId: selectedObjectId === id ? null : selectedObjectId,
      saveStatus: 'unsaved',
    });
  },

  duplicateObject: (id: string) => {
    const { scene } = get();
    if (!scene) return null;

    if (scene.objects.length >= 30) {
      return null;
    }

    const target = scene.objects.find((obj) => obj.id === id);
    if (!target) return null;

    useHistoryStore.getState().pushSnapshot(scene);

    const clone: SceneObject = {
      id: `obj-${target.type}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type: target.type,
      transform: {
        position: [
          target.transform.position[0] + 0.5,
          target.transform.position[1],
          target.transform.position[2] + 0.5,
        ],
        rotation: [...target.transform.rotation],
        scale: [...target.transform.scale],
      },
      content: JSON.parse(JSON.stringify(target.content)),
    };

    set({
      scene: { ...scene, objects: [...scene.objects, clone] },
      selectedObjectId: clone.id,
      saveStatus: 'unsaved',
    });

    return clone;
  },

  setLightingPreset: (preset: LightingPreset) => {
    const { scene } = get();
    if (!scene) return;

    useHistoryStore.getState().pushSnapshot(scene);

    set({
      scene: {
        ...scene,
        environment: {
          ...scene.environment,
          lightingPreset: preset,
        },
      },
      saveStatus: 'unsaved',
    });
  },

  setBackground: (preset: BackgroundPreset) => {
    const { scene } = get();
    if (!scene) return;

    useHistoryStore.getState().pushSnapshot(scene);

    set({
      scene: {
        ...scene,
        environment: {
          ...scene.environment,
          background: preset,
        },
      },
      saveStatus: 'unsaved',
    });
  },

  setAssets: (assets: StudioAssetItem[]) => set({ assets }),
  addAsset: (asset: StudioAssetItem) => set((s) => ({ assets: [asset, ...s.assets] })),
  removeAsset: (assetId: string) =>
    set((s) => ({ assets: s.assets.filter((a) => a.id !== assetId) })),
  setIsLoadingAssets: (loading: boolean) => set({ isLoadingAssets: loading }),

  setSaveStatus: (status: SaveStatus, error?: string) =>
    set({ saveStatus: status, saveErrorMessage: error || null }),
  markSaved: () =>
    set({
      saveStatus: 'saved',
      lastSavedAt: new Date().toLocaleTimeString(),
      saveErrorMessage: null,
    }),

  undo: () => {
    const { scene } = get();
    if (!scene) return;
    const prev = useHistoryStore.getState().undo(scene);
    if (prev) {
      set({
        scene: prev,
        saveStatus: 'unsaved',
      });
    }
  },

  redo: () => {
    const { scene } = get();
    if (!scene) return;
    const next = useHistoryStore.getState().redo(scene);
    if (next) {
      set({
        scene: next,
        saveStatus: 'unsaved',
      });
    }
  },

  canUndo: () => useHistoryStore.getState().past.length > 0,
  canRedo: () => useHistoryStore.getState().future.length > 0,
}));
