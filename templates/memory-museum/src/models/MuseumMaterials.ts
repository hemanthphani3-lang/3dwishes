/**
 * Premium Architectural Materials & Aesthetic Parameters for Memory Museum
 * Designed for warm ivory sanctuary aesthetic, classical museum proportions, and subtle specular lighting.
 */

export interface MaterialSpecification {
  color: string;
  roughness: number;
  metalness: number;
  emissive?: string;
  emissiveIntensity?: number;
  transmission?: number;
  opacity?: number;
  transparent?: boolean;
}

export const MUSEUM_MATERIALS = {
  // Walls: Warm ivory limestone with gentle diffuse scattering
  limestoneWall: {
    color: '#F8F5EE',
    roughness: 0.88,
    metalness: 0.02,
  },
  // Wainscoting: Rich warm taupe stone baseboards
  wainscoting: {
    color: '#E8E1D3',
    roughness: 0.72,
    metalness: 0.05,
  },
  // Columns: Classical carved fluted stone
  flutedColumn: {
    color: '#EDE7DC',
    roughness: 0.65,
    metalness: 0.04,
  },
  // Trim & Picture Rails: Brushed architectural bronze
  brushedBronze: {
    color: '#BFA075',
    roughness: 0.38,
    metalness: 0.85,
  },
  // Floor: Polished travertine marble tiles with subtle reflection
  travertineFloor: {
    color: '#EDE6DB',
    roughness: 0.35,
    metalness: 0.08,
  },
  // Sanctuary Dais: Elevated marble platform in the northern rotunda
  daisMarble: {
    color: '#F2EDE4',
    roughness: 0.3,
    metalness: 0.1,
  },
  // Ceiling: Off-white coffered plaster with warm ambient bounce
  cofferedCeiling: {
    color: '#FAF8F5',
    roughness: 0.95,
    metalness: 0.0,
  },
  // Skylight Glass: Semi-translucent architectural art-glass
  skylightGlass: {
    color: '#FFFDF5',
    roughness: 0.15,
    metalness: 0.1,
    emissive: '#FFF5DC',
    emissiveIntensity: 0.35,
  },
  // Sconce Lantern: Warm glowing light source fixture
  sconceLantern: {
    color: '#FFF2CC',
    roughness: 0.2,
    metalness: 0.1,
    emissive: '#FFDE99',
    emissiveIntensity: 0.9,
  },
  // Glass Display Vitrine / Pedestal: Museum-grade showcase glass
  vitrineGlass: {
    color: '#EBF4F6',
    roughness: 0.1,
    metalness: 0.1,
    opacity: 0.45,
    transparent: true,
  },
  // Velvet Stanchion Ropes: Deep archival burgundy velvet
  velvetRope: {
    color: '#6B1A24',
    roughness: 0.9,
    metalness: 0.05,
  },
  // Stanchion Posts: Polished gold / brass
  polishedBrass: {
    color: '#D4AF37',
    roughness: 0.25,
    metalness: 0.9,
  },
} as const satisfies Record<string, MaterialSpecification>;

export const MUSEUM_ZONES = [
  {
    id: 'foyer',
    title: 'The Entrance Foyer & Grand Portal',
    description: 'Welcome monument, visitor benches, and orienting dedication plaque.',
    bounds: { minZ: 4.5, maxZ: 12.0, minX: -10, maxX: 10 },
    lightingMood: 'soft-welcoming',
  },
  {
    id: 'east-gallery',
    title: 'Eastern Gallery: Family Milestones',
    description: 'Generations of celebrations, life chapters, coastal reunions, and legacy dedications.',
    bounds: { minZ: -16.0, maxZ: 4.0, minX: 2.0, maxX: 10.0 },
    lightingMood: 'warm-golden',
  },
  {
    id: 'west-gallery',
    title: 'Western Gallery: Journeys & Expeditions',
    description: 'Travel reflections, mountain ridges, alpine sunsets, and shared wanderlust.',
    bounds: { minZ: -16.0, maxZ: 4.0, minX: -10.0, maxX: -2.0 },
    lightingMood: 'crisp-gallery',
  },
  {
    id: 'north-atrium',
    title: 'Northern Sanctuary: Quiet Reflections',
    description: 'Central multi-photo Memory Wall, classical marble bust, and ambient phonograph reflections.',
    bounds: { minZ: -20.0, maxZ: -14.0, minX: -8.0, maxX: 8.0 },
    lightingMood: 'contemplative-candlelight',
  },
] as const;
