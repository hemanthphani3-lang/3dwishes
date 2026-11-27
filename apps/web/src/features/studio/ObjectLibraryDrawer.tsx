import { Image, FileText, LayoutGrid, Volume2, Sparkles, Box, Plus } from 'lucide-react';
import type { SceneObjectType } from '@experience-platform/scene-schema';
import { useStudioStore } from './useStudioStore';
import { useEngineStore } from '../../stores/useEngineStore';

interface ObjectCardItem {
  type: SceneObjectType;
  title: string;
  category: string;
  description: string;
  icon: typeof Image;
}

const AVAILABLE_OBJECTS: ObjectCardItem[] = [
  {
    type: 'photo-frame',
    title: 'Photo Frame',
    category: 'Visual Media',
    description: 'Museum-grade archival picture frame with customizable frame finishes and matting.',
    icon: Image,
  },
  {
    type: 'text-plaque',
    title: 'Text Plaque',
    category: 'Literature & Inscription',
    description: 'Sculpted gallery wall plaque for dedications, letters, stories, and historical records.',
    icon: FileText,
  },
  {
    type: 'memory-wall',
    title: 'Memory Wall',
    category: 'Galleries',
    description: 'A curated multi-photo montage arrangement with multiple grid layouts.',
    icon: LayoutGrid,
  },
  {
    type: 'audio-player',
    title: 'Antique Music Recorder',
    category: 'Soundscape & Voice',
    description: 'Vintage gramophone recorder playing oral histories, personal voice notes, or music.',
    icon: Volume2,
  },
  {
    type: 'welcome-board',
    title: 'Welcome Pedestal',
    category: 'Architecture',
    description: 'Grand introductory stand greeting arriving guests at the gallery threshold.',
    icon: Sparkles,
  },
  {
    type: 'decorative-object',
    title: 'Architectural Decoration',
    category: 'Sculpture & Decor',
    description: 'Classical marble pedestals, busts, benches, stanchions, and urns.',
    icon: Box,
  },
];

export function ObjectLibraryDrawer() {
  const scene = useStudioStore((s) => s.scene);
  const addObject = useStudioStore((s) => s.addObject);

  if (!scene) return null;

  const currentCount = scene.objects.length;
  const maxObjects = 30;
  const isFull = currentCount >= maxObjects;

  const handleAdd = (type: SceneObjectType) => {
    // Spawn 2m in front of wherever the creator avatar is standing
    const playerPos = useEngineStore.getState().telemetry?.position;
    const jitterX = (Math.random() - 0.5) * 1.0;
    const jitterZ = (Math.random() - 0.5) * 1.0;

    let posX = jitterX;
    let posZ = jitterZ;

    if (playerPos && playerPos.length >= 3) {
      posX = playerPos[0] + jitterX;
      posZ = playerPos[2] - 2.0 + jitterZ;
    }

    addObject(type, {
      position: [Math.round(posX * 10) / 10, 1.5, Math.round(posZ * 10) / 10],
    });
  };

  return (
    <div className="flex flex-col h-full bg-ivory-50 text-neutral-800">
      {/* Drawer Header */}
      <div className="p-4 border-b border-ivory-200">
        <h2 className="font-serif text-lg font-bold text-neutral-900">Object Library</h2>
        <p className="text-xs text-neutral-600 mt-0.5">
          Select an archival element to place in your 3D gallery hall.
        </p>

        {/* Capacity bar */}
        <div className="mt-3">
          <div className="flex justify-between items-center text-xs mb-1">
            <span className="text-neutral-600">Scene Objects</span>
            <span className={`font-semibold ${isFull ? 'text-red-600' : 'text-neutral-800'}`}>
              {currentCount} / {maxObjects}
            </span>
          </div>
          <div className="w-full h-1.5 bg-ivory-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isFull ? 'bg-red-500' : 'bg-terracotta-600'
              }`}
              style={{ width: `${Math.min(100, (currentCount / maxObjects) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Cards list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {AVAILABLE_OBJECTS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.type}
              onClick={() => !isFull && handleAdd(item.type)}
              className="p-3.5 bg-white rounded-xl border border-ivory-200 shadow-sm hover:border-terracotta-300 transition-all group cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-ivory-100 text-terracotta-700 group-hover:bg-terracotta-50 transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-neutral-900 truncate">
                      {item.title}
                    </h3>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-600 px-1.5 py-0.5 bg-ivory-100 rounded">
                      {item.category}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 line-clamp-2 mt-1">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-ivory-100 flex justify-end">
                <button
                  type="button"
                  data-testid={`add-object-${item.type}`}
                  disabled={isFull}
                  onClick={() => handleAdd(item.type)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    isFull
                      ? 'bg-neutral-100 text-neutral-600 cursor-not-allowed'
                      : 'bg-ivory-100 text-neutral-800 hover:bg-terracotta-600 hover:text-white'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add to Scene
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
