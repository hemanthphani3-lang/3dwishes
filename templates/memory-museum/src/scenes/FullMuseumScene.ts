import type { SceneData } from '@experience-platform/scene-schema';

/**
 * The Definitive Memory Museum Flagship Experience Scene
 * Curated across three distinct thematic architectural zones:
 * 1. Foyer & Grand Entrance (Spawn & Welcome)
 * 2. Eastern Gallery: "Family Milestones"
 * 3. Western Gallery: "Journeys & Travel"
 * 4. Northern Sanctuary: "Quiet Reflections" (Memory Wall & Spatial Audio Station)
 */
export const fullMuseumFlagshipScene: SceneData = {
  schemaVersion: 1,
  template: {
    slug: 'memory-museum',
    version: 1,
  },
  environment: {
    lightingPreset: 'warm',
    background: 'warm-ivory',
    musicEnabled: true,
    ambientVolume: 0.45,
  },
  spawn: {
    position: [0, 0.2, 7.5],
    rotation: [0, 0, 0],
  },
  objects: [
    // ------------------------------------------------------------------------
    // ZONE 1: THE GRAND ENTRANCE FOYER
    // ------------------------------------------------------------------------
    {
      id: 'welcome-monument',
      type: 'welcome-board',
      transform: {
        position: [0, 0, 4.0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        welcomeTitle: 'The Memory Sanctuary',
        welcomeMessage:
          'Welcome to this curated celebration of life chapters, family milestones, and shared journeys. Walk forward into the gallery wings to inspect each photograph, read archival inscriptions, and listen to spoken reflections.',
        creatorSignature: 'The Curator & Archivist',
      },
    },
    {
      id: 'foyer-bench-west',
      type: 'decorative-object',
      transform: {
        position: [-4.8, 0, 5.2],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'bench',
        materialFinish: 'dark-wood',
      },
    },
    {
      id: 'foyer-bench-east',
      type: 'decorative-object',
      transform: {
        position: [4.8, 0, 5.2],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'bench',
        materialFinish: 'dark-wood',
      },
    },

    // ------------------------------------------------------------------------
    // ZONE 2: EASTERN GALLERY — "FAMILY MILESTONES"
    // ------------------------------------------------------------------------
    {
      id: 'photo-family-generations',
      type: 'photo-frame',
      transform: {
        position: [9.85, 1.85, 1.5],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        assetId: 'family-coastal-sunset',
        caption: 'Three Generations by the Shore',
        description:
          'A gentle coastal breeze as the sun dipped beneath the Atlantic horizon. Three generations gathered around the fire pit, sharing timeless laughter and stories.',
        aspectRatio: 1.333,
        frameColor: '#3D352E',
      },
    },
    {
      id: 'plaque-family-dedication',
      type: 'text-plaque',
      transform: {
        position: [9.85, 1.6, -1.5],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        title: 'Dedication to Enduring Roots',
        body: 'The roots of a family tree weather every season. May every milestone recorded along this corridor remind us that home is not a place, but the people who stand beside us.',
        style: 'bronze',
      },
    },
    {
      id: 'photo-family-autumn-walk',
      type: 'photo-frame',
      transform: {
        position: [9.85, 1.85, -4.5],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        assetId: 'autumn-park-walk',
        caption: 'First Steps into Autumn',
        description:
          'Crisp October morning beneath ancient golden oaks. The very first steps into a new chapter of independence and wonder.',
        aspectRatio: 1.0,
        frameColor: '#524132',
      },
    },
    {
      id: 'plaque-family-reflection',
      type: 'text-plaque',
      transform: {
        position: [9.85, 1.6, -7.5],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        title: 'Moments Softened by Time',
        body: 'We do not measure our lives by the breaths we take, but by the quiet moments that leave us breathless. Love keeps every memory vivid long after the hour has passed.',
        style: 'marble',
      },
    },
    {
      id: 'photo-family-courtyard',
      type: 'photo-frame',
      transform: {
        position: [9.85, 1.85, -10.5],
        rotation: [0, -Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        assetId: 'courtyard-celebration',
        caption: 'A Decade of Togetherness',
        description:
          'Dinner beneath string lights in the stone courtyard. Toasted glasses, acoustic guitars, and the warmth of unconditional friendship.',
        aspectRatio: 1.5,
        frameColor: '#2A2521',
      },
    },

    // ------------------------------------------------------------------------
    // ZONE 3: WESTERN GALLERY — "JOURNEYS & TRAVEL"
    // ------------------------------------------------------------------------
    {
      id: 'photo-travel-florence',
      type: 'photo-frame',
      transform: {
        position: [-9.85, 1.85, 1.5],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        assetId: 'florence-solstice-terracotta',
        caption: 'Summer Solstice in Florence',
        description:
          'Golden hour light catching the terracotta rooftops along the Arno. A memory of warm espresso, cobblestone streets, and the promise of uncharted days.',
        aspectRatio: 1.333,
        frameColor: '#3D352E',
      },
    },
    {
      id: 'plaque-travel-wanderlust',
      type: 'text-plaque',
      transform: {
        position: [-9.85, 1.6, -1.5],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        title: 'The Open Horizon',
        body: 'To travel is to discover that everyone is wrong about other countries. In every distant valley, we found familiar hearts beating to the same quiet rhythm.',
        style: 'bronze',
      },
    },
    {
      id: 'photo-travel-alpine-ridge',
      type: 'photo-frame',
      transform: {
        position: [-9.85, 1.85, -4.5],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        assetId: 'alpine-ridge-dawn',
        caption: 'Dawn at the Alpine Ridge',
        description:
          'Crisp sub-zero mountain air at 3,000 meters. The sun pierced through the fog bank, revealing the jagged granite spires of the Mont Blanc massif.',
        aspectRatio: 1.0,
        frameColor: '#2E3A42',
      },
    },
    {
      id: 'plaque-travel-navigation',
      type: 'text-plaque',
      transform: {
        position: [-9.85, 1.6, -7.5],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        title: 'Compass & Waypoints',
        body: 'Not all those who wander are lost. The trails we carved into granite and snow remain forever etched into who we have become.',
        style: 'wood',
      },
    },
    {
      id: 'photo-travel-harbor',
      type: 'photo-frame',
      transform: {
        position: [-9.85, 1.85, -10.5],
        rotation: [0, Math.PI / 2, 0],
        scale: [1, 1, 1],
      },
      content: {
        assetId: 'aegean-harbor-dusk',
        caption: 'Lanterns Over the Aegean',
        description:
          'Fishing skiffs rocking gently against wooden moorings at twilight. Blue hour reflections across calm Aegean waters.',
        aspectRatio: 1.5,
        frameColor: '#443528',
      },
    },

    // ------------------------------------------------------------------------
    // ZONE 4: NORTHERN SANCTUARY — "QUIET REFLECTIONS"
    // ------------------------------------------------------------------------
    {
      id: 'flagship-memory-wall',
      type: 'memory-wall',
      transform: {
        position: [0, 2.3, -19.85],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        wallTitle: 'Moments That Defined Us',
        photoAssetIds: [
          'memory-card-1',
          'memory-card-2',
          'memory-card-3',
          'memory-card-4',
          'memory-card-5',
          'memory-card-6',
        ],
        layout: 'grid-3x2',
      },
    },
    {
      id: 'sanctuary-sculpture-bust',
      type: 'decorative-object',
      transform: {
        position: [0, 0, -16.2],
        rotation: [0, 0, 0],
        scale: [1.15, 1.15, 1.15],
      },
      content: {
        presetModel: 'sculpture-bust',
        materialFinish: 'marble',
      },
    },
    {
      id: 'sanctuary-stanchion-left',
      type: 'decorative-object',
      transform: {
        position: [-2.5, 0, -18.2],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'stanchion',
        materialFinish: 'brass',
      },
    },
    {
      id: 'sanctuary-stanchion-right',
      type: 'decorative-object',
      transform: {
        position: [2.5, 0, -18.2],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'stanchion',
        materialFinish: 'brass',
      },
    },
    {
      id: 'phonograph-audio-reflection',
      type: 'audio-player',
      transform: {
        position: [-2.8, 0, -5.5],
        rotation: [0, Math.PI / 4, 0],
        scale: [1, 1, 1],
      },
      content: {
        audioAssetId: 'curator-reflection-audio',
        label: "Curator's Reflection: On Memory & Preserving Moments",
        autoPlay: false,
        loop: true,
        attenuationRange: 14,
      },
    },
    {
      id: 'gallery-plant-pedestal-left',
      type: 'decorative-object',
      transform: {
        position: [-2.6, 0, -12.0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'plant-pedestal',
        materialFinish: 'stone',
      },
    },
    {
      id: 'gallery-plant-pedestal-right',
      type: 'decorative-object',
      transform: {
        position: [2.6, 0, -12.0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {
        presetModel: 'plant-pedestal',
        materialFinish: 'stone',
      },
    },
  ],
};
