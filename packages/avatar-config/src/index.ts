/**
 * Canonical Skeleton Definition: mm_humanoid_v1
 * All humanoid character meshes and garments must bind to this hierarchy.
 */
export const CANONICAL_SKELETON_ID = "mm_humanoid_v1";

export const CANONICAL_BONES = [
  "Root",
  "Hips",
  "Spine",
  "Spine1",
  "Spine2",
  "Neck",
  "Head",
  "LeftEye",
  "RightEye",
  "LeftShoulder",
  "LeftArm",
  "LeftForeArm",
  "LeftHand",
  "RightShoulder",
  "RightArm",
  "RightForeArm",
  "RightHand",
  "LeftUpLeg",
  "LeftLeg",
  "LeftFoot",
  "LeftToeBase",
  "RightUpLeg",
  "RightLeg",
  "RightFoot",
  "RightToeBase",
] as const;

export type CanonicalBone = typeof CANONICAL_BONES[number];

/**
 * Socket attachments for non-deforming modular accessories
 */
export const ATTACHMENT_SOCKETS = {
  HEAD_CROWN: { bone: "Head", offset: [0, 0.14, 0] },
  HEAD_FACE: { bone: "Head", offset: [0, 0.05, 0.12] },
  HEAD_EYES: { bone: "Head", offset: [0, 0.04, 0.10] },
  LEFT_WRIST: { bone: "LeftHand", offset: [0.03, 0.01, 0] },
  RIGHT_WRIST: { bone: "RightHand", offset: [-0.03, 0.01, 0] },
  CHEST_BADGE: { bone: "Spine2", offset: [0.08, 0.05, 0.14] },
  BACK_SLOT: { bone: "Spine2", offset: [0, -0.08, -0.12] },
} as const;

/**
 * Color palettes curated for high-end character appearance
 */
export const SKIN_TONE_PALETTE = [
  { id: "fair", label: "Alabaster", hex: "#F7DAC6" },
  { id: "warm_light", label: "Warm Sand", hex: "#F3CDA8" },
  { id: "medium", label: "Golden Honey", hex: "#E0AC69" },
  { id: "olive", label: "Mediterranean Olive", hex: "#C68642" },
  { id: "rich_bronze", label: "Rich Bronze", hex: "#8D5524" },
  { id: "deep_espresso", label: "Deep Espresso", hex: "#3B2219" },
] as const;

export const HAIR_COLOR_PALETTE = [
  { id: "jet_black", label: "Jet Black", hex: "#121212" },
  { id: "dark_brown", label: "Dark Espresso", hex: "#2B1D16" },
  { id: "chestnut", label: "Chestnut Auburn", hex: "#5C3317" },
  { id: "caramel_blonde", label: "Caramel Blonde", hex: "#BA8C4C" },
  { id: "platinum", label: "Nordic Platinum", hex: "#E5E1D8" },
  { id: "silver_fox", label: "Titanium Silver", hex: "#9E9E9E" },
  { id: "crimson", label: "Velvet Crimson", hex: "#6B1D28" },
] as const;

export const CLOTHING_COLOR_PALETTE = [
  { id: "midnight", label: "Midnight Navy", hex: "#0F172A" },
  { id: "charcoal", label: "Obsidian Charcoal", hex: "#1E293B" },
  { id: "limestone", label: "Limestone Ivory", hex: "#F8F6F0" },
  { id: "curator_burgundy", label: "Royal Burgundy", hex: "#4A0E17" },
  { id: "forest_emerald", label: "Deep Forest", hex: "#143D28" },
  { id: "camel_cashmere", label: "Camel Cashmere", hex: "#C19A6B" },
  { id: "raw_indigo", label: "Raw Denim Indigo", hex: "#1C3144" },
] as const;

/**
 * Camera Framing Presets for the 3D Customization Studio
 */
export const STUDIO_CAMERA_PRESETS = {
  FULL_BODY: {
    target: [0, 0.95, 0],
    position: [0, 1.1, 2.8],
    fov: 35,
  },
  FACE_PORTRAIT: {
    target: [0, 1.65, 0],
    position: [0, 1.68, 0.85],
    fov: 30,
  },
  UPPER_BODY: {
    target: [0, 1.30, 0],
    position: [0, 1.35, 1.5],
    fov: 32,
  },
  LOWER_BODY: {
    target: [0, 0.55, 0],
    position: [0, 0.60, 1.6],
    fov: 32,
  },
  FOOTWEAR: {
    target: [0, 0.15, 0],
    position: [0, 0.25, 0.9],
    fov: 28,
  },
} as const;

export type StudioCameraPreset = keyof typeof STUDIO_CAMERA_PRESETS;
