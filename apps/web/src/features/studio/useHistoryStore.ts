import { create } from 'zustand';
import type { SceneData } from '@experience-platform/scene-schema';

const MAX_HISTORY_STEPS = 50;

export interface HistoryState {
  past: SceneData[];
  future: SceneData[];
  pushSnapshot: (scene: SceneData) => void;
  undo: (currentScene: SceneData) => SceneData | null;
  redo: (currentScene: SceneData) => SceneData | null;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],

  pushSnapshot: (scene: SceneData) => {
    // Deep clone to avoid mutating history
    const clone = JSON.parse(JSON.stringify(scene)) as SceneData;
    set((state) => ({
      past: [...state.past.slice(-(MAX_HISTORY_STEPS - 1)), clone],
      future: [], // New action clears redo stack
    }));
  },

  undo: (currentScene: SceneData) => {
    const { past, future } = get();
    if (past.length === 0) return null;

    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);
    const currentClone = JSON.parse(JSON.stringify(currentScene)) as SceneData;

    set({
      past: newPast,
      future: [currentClone, ...future.slice(0, MAX_HISTORY_STEPS - 1)],
    });

    return JSON.parse(JSON.stringify(previous)) as SceneData;
  },

  redo: (currentScene: SceneData) => {
    const { past, future } = get();
    if (future.length === 0) return null;

    const next = future[0];
    const newFuture = future.slice(1);
    const currentClone = JSON.parse(JSON.stringify(currentScene)) as SceneData;

    set({
      past: [...past.slice(-(MAX_HISTORY_STEPS - 1)), currentClone],
      future: newFuture,
    });

    return JSON.parse(JSON.stringify(next)) as SceneData;
  },

  clear: () => {
    set({ past: [], future: [] });
  },
}));
