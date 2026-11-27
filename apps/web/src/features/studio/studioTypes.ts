import type { SceneData, SceneObject, SceneObjectType, Transform, LightingPreset, BackgroundPreset } from '@experience-platform/scene-schema';

export type GizmoMode = 'translate' | 'rotate' | 'scale';
export type StudioSidebarTab = 'library' | 'inspector' | 'assets' | 'environment';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'unsaved' | 'error';

export interface StudioAssetItem {
  id: string;
  experienceId: string;
  ownerId: string;
  assetType: 'image' | 'audio' | 'video';
  storagePath: string;
  mimeType: string;
  fileSize: number;
  publicUrl?: string;
  metadata: {
    originalFilename?: string;
    extension?: string;
    width?: number;
    height?: number;
    duration?: number;
    mediaType?: 'image' | 'audio' | 'video';
  };
  processingStatus: 'pending' | 'processing' | 'ready' | 'failed';
  createdAt: string;
}

export interface StudioState {
  // Experience metadata
  experienceId: string | null;
  experienceTitle: string;
  templateSlug: string;

  // Scene Data
  scene: SceneData | null;
  selectedObjectId: string | null;

  // Viewport / Controls
  gizmoMode: GizmoMode;
  gridSnap: number; // 0 (free), 0.25, 0.5, 1.0
  rotationSnap: number; // 0 (free), 15, 45, 90 (deg)
  isDraggingGizmo: boolean;
  isPreviewMode: boolean; // First-person preview mode toggle
  studioNavMode: 'avatar' | 'orbit'; // Creator movement mode

  // Sidebars
  activeTab: StudioSidebarTab;
  isSidebarOpen: boolean;

  // Save telemetry
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  saveErrorMessage: string | null;

  // Assets list
  assets: StudioAssetItem[];
  isLoadingAssets: boolean;

  // Actions
  initStudio: (experienceId: string, title: string, scene: SceneData) => void;
  setScene: (scene: SceneData, recordHistory?: boolean) => void;
  selectObject: (id: string | null) => void;
  setGizmoMode: (mode: GizmoMode) => void;
  setGridSnap: (snap: number) => void;
  setRotationSnap: (snap: number) => void;
  setIsDraggingGizmo: (isDragging: boolean) => void;
  setIsPreviewMode: (isPreview: boolean) => void;
  setStudioNavMode: (mode: 'avatar' | 'orbit') => void;
  setActiveTab: (tab: StudioSidebarTab) => void;
  toggleSidebar: (open?: boolean) => void;

  // Object Mutations
  addObject: (type: SceneObjectType, customTransform?: Partial<Transform>) => SceneObject | null;
  updateObjectTransform: (id: string, transform: Partial<Transform>, commitHistory?: boolean) => void;
  updateObjectContent: (id: string, content: Partial<Record<string, unknown>>) => void;
  deleteObject: (id: string) => void;
  duplicateObject: (id: string) => SceneObject | null;

  // Environment Mutations
  setLightingPreset: (preset: LightingPreset) => void;
  setBackground: (preset: BackgroundPreset) => void;

  // Assets Actions
  setAssets: (assets: StudioAssetItem[]) => void;
  addAsset: (asset: StudioAssetItem) => void;
  removeAsset: (assetId: string) => void;
  setIsLoadingAssets: (loading: boolean) => void;

  // Save Actions
  setSaveStatus: (status: SaveStatus, error?: string) => void;
  markSaved: () => void;

  // History Actions
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}
