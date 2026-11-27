import { useState } from 'react';
import type { SceneData, SceneObject } from '@experience-platform/scene-schema';
import { PlayerController } from './physics/PlayerController';
import { InteractionRaycaster } from './interaction/InteractionRaycaster';
import { EnvironmentLights } from './EnvironmentLights';
import { MemoryMuseumShell } from '../templates/MemoryMuseumShell';
import { LightingRig } from '../templates/LightingRig';
import { SceneObjectRenderer } from '../objects/SceneObjectRenderer';

/**
 * Rich showcase scene containing all 6 Memory Museum object types plus a fallback object
 */
export const memoryMuseumShowcaseScene: SceneData = {
  schemaVersion: 1,
  template: {
    slug: 'memory-museum',
    version: 1,
  },
  environment: {
    lightingPreset: 'warm',
    background: 'warm-ivory',
    musicEnabled: false,
    ambientVolume: 0.5,
  },
  spawn: {
    position: [0, 0.2, 7.5],
    rotation: [0, 0, 0],
  },
  objects: [
    // 1. Welcome Board at the Entrance Foyer
    {
      id: 'welcome-entrance-board',
      type: 'welcome-board',
      transform: {
        position: [0, 0, 3.8],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        welcomeTitle: 'The Memory Sanctuary',
        welcomeMessage:
          'Welcome to this curated collection of cherished moments, reflections, and timeless memories. Step forward and approach the exhibits to inspect them.',
        creatorSignature: 'Curator',
      },
    },

    // 2. Photo Frame mounted on the West Wall
    {
      id: 'photo-frame-west-1',
      type: 'photo-frame',
      transform: {
        position: [-9.85, 1.8, 0],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        assetId: 'cherished-summer-memory',
        caption: 'Summer Solstice in Florence',
        description:
          'Golden hour light catching the terracotta rooftops of Tuscany. A memory of warm evenings and laughter.',
        aspectRatio: 1.333,
        frameColor: '#3D352E',
      },
    },

    // 3. Second Photo Frame on West Wall
    {
      id: 'photo-frame-west-2',
      type: 'photo-frame',
      transform: {
        position: [-9.85, 1.8, -6],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        assetId: 'mountain-pass',
        caption: 'Dawn at the Alpine Ridge',
        description:
          'Clear mountain air as the sun broke over snow-capped peaks. An unforgettable expedition.',
        aspectRatio: 1.0,
        frameColor: '#524132',
      },
    },

    // 4. Inscription Plaque on East Wall
    {
      id: 'text-plaque-east-1',
      type: 'text-plaque',
      transform: {
        position: [9.85, 1.6, 0],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        title: 'Dedication to Timeless Bonds',
        body: 'Dedicated to the moments that shaped us, the quiet conversations that lasted until morning, and the friendships that span across miles and decades.',
        style: 'bronze',
      },
    },

    // 5. Marble Text Plaque on East Wall
    {
      id: 'text-plaque-east-2',
      type: 'text-plaque',
      transform: {
        position: [9.85, 1.6, -6],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        title: 'A Reflection on Memory',
        body: 'We do not remember days; we remember moments. Time softens the edges, but love keeps the heart of every memory vivid.',
        style: 'marble',
      },
    },

    // 6. Memory Wall on North Wall
    {
      id: 'memory-wall-north',
      type: 'memory-wall',
      transform: {
        position: [0, 2.2, -19.85],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        wallTitle: 'Years of Shared Celebrations',
        photoAssetIds: ['photo-1', 'photo-2', 'photo-3', 'photo-4', 'photo-5', 'photo-6'],
        layout: 'grid-3x2',
      },
    },

    // 7. Audio Station Phonograph on Central Corridor
    {
      id: 'audio-station-phonograph',
      type: 'audio-player',
      transform: {
        position: [-2.4, 0, -5],
        rotation: [0, Math.PI / 4, 0],
        scale: [1, 1, 1],
      },
      content: {
        audioAssetId: 'curator-reflection-voice',
        label: 'Voice Note: Opening Reflection',
        autoPlay: false,
        loop: true,
        attenuationRange: 12,
      },
    },

    // 8. Decorative Visitor Benches in Foyer
    {
      id: 'bench-left',
      type: 'decorative-object',
      transform: {
        position: [-4.5, 0, 4.5],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'bench',
        materialFinish: 'dark-wood',
      },
    },
    {
      id: 'bench-right',
      type: 'decorative-object',
      transform: {
        position: [4.5, 0, 4.5],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'bench',
        materialFinish: 'dark-wood',
      },
    },

    // 9. Classical Sculpture Bust in North Rotunda
    {
      id: 'sculpture-north',
      type: 'decorative-object',
      transform: {
        position: [0, 0, -16],
        rotation: [0, 0, 0],
        scale: [1.1, 1.1, 1.1],
      },
      content: {
        presetModel: 'sculpture-bust',
        materialFinish: 'marble',
      },
    },

    // 10. Plant Pedestals flanking the corridor
    {
      id: 'plant-pedestal-left',
      type: 'decorative-object',
      transform: {
        position: [-2.5, 0, -11],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'plant-pedestal',
        materialFinish: 'stone',
      },
    },
    {
      id: 'plant-pedestal-right',
      type: 'decorative-object',
      transform: {
        position: [2.5, 0, -11],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'plant-pedestal',
        materialFinish: 'stone',
      },
    },

    // 11. Stanchions near the North Wall
    {
      id: 'stanchion-left',
      type: 'decorative-object',
      transform: {
        position: [-2.2, 0, -18.2],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'stanchion',
        materialFinish: 'brass',
      },
    },
    {
      id: 'stanchion-right',
      type: 'decorative-object',
      transform: {
        position: [2.2, 0, -18.2],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'stanchion',
        materialFinish: 'brass',
      },
    },
  ],
};

export interface MemoryMuseumArenaProps {
  scene?: SceneData;
  selectedObjectId?: string | null;
  onSelectObject?: (object: SceneObject) => void;
}

export function MemoryMuseumArena({
  scene = memoryMuseumShowcaseScene,
  selectedObjectId,
  onSelectObject,
}: MemoryMuseumArenaProps) {
  const [activeScene] = useState<SceneData>(scene);

  return (
    <>
      {/* Environment Lighting & Background */}
      <EnvironmentLights environment={activeScene.environment} />
      <LightingRig />

      {/* Architectural Museum Shell (Room, walls, columns, colliders) */}
      <MemoryMuseumShell />

      {/* Player Controller & Interaction Raycaster */}
      <PlayerController
        spawnPosition={activeScene.spawn.position}
        spawnRotation={activeScene.spawn.rotation}
      />
      <InteractionRaycaster />

      {/* Render all 3D scene objects via dynamic SceneObjectRenderer */}
      {activeScene.objects.map((obj) => (
        <SceneObjectRenderer
          key={obj.id}
          object={obj}
          selected={obj.id === selectedObjectId}
          onSelect={onSelectObject}
        />
      ))}
    </>
  );
}
