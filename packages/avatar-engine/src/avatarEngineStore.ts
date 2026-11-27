import { create } from 'zustand';
import type { AvatarLoadout } from '@experience-platform/avatar-types';
import { DEFAULT_AVATAR_LOADOUT } from '@experience-platform/avatar-assets';

/**
 * Avatar Engine Store
 * Manages the visitor's current loadout, preview state, and customization session.
 */
interface AvatarEngineState {
  /** Current active loadout (applied in the museum) */
  activeLoadout: AvatarLoadout;
  /** Temporary loadout being previewed in the studio (not yet committed) */
  previewLoadout: AvatarLoadout;
  /** Whether the customization studio is open */
  isStudioOpen: boolean;
  /** Tracks whether the preview has unsaved changes */
  hasUnsavedChanges: boolean;

  // Actions
  openStudio: () => void;
  closeStudio: () => void;
  setPreviewSlot: <K extends keyof AvatarLoadout>(slot: K, value: AvatarLoadout[K]) => void;
  setPreviewColor: (colorKey: keyof AvatarLoadout['colors'], hex: string) => void;
  commitPreview: () => void;
  discardPreview: () => void;
  restoreLoadout: (loadout: AvatarLoadout) => void;
}

export const useAvatarEngine = create<AvatarEngineState>((set) => ({
  activeLoadout: DEFAULT_AVATAR_LOADOUT,
  previewLoadout: DEFAULT_AVATAR_LOADOUT,
  isStudioOpen: false,
  hasUnsavedChanges: false,

  openStudio: () =>
    set((state) => ({
      isStudioOpen: true,
      previewLoadout: { ...state.activeLoadout },
      hasUnsavedChanges: false,
    })),

  closeStudio: () => set({ isStudioOpen: false }),

  setPreviewSlot: (slot, value) =>
    set((state) => ({
      previewLoadout: { ...state.previewLoadout, [slot]: value },
      hasUnsavedChanges: true,
    })),

  setPreviewColor: (colorKey, hex) =>
    set((state) => ({
      previewLoadout: {
        ...state.previewLoadout,
        colors: { ...state.previewLoadout.colors, [colorKey]: hex },
      },
      hasUnsavedChanges: true,
    })),

  commitPreview: () =>
    set((state) => ({
      activeLoadout: { ...state.previewLoadout },
      hasUnsavedChanges: false,
    })),

  discardPreview: () =>
    set((state) => ({
      previewLoadout: { ...state.activeLoadout },
      hasUnsavedChanges: false,
    })),

  restoreLoadout: (loadout) =>
    set({
      activeLoadout: loadout,
      previewLoadout: loadout,
      hasUnsavedChanges: false,
    }),
}));
