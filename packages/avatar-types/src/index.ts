import { z } from "zod";

/**
 * Avatar customization slots
 */
export const AvatarSlotSchema = z.enum([
  "base_body",
  "hair",
  "top",
  "bottom",
  "shoes",
  "accessory",
  "emote",
]);
export type AvatarSlot = z.infer<typeof AvatarSlotSchema>;

/**
 * Color customization schema (hex codes or normalized RGB)
 */
export const ColorCustomizationSchema = z.object({
  skin: z.string().default("#E0AC69"),
  hair: z.string().default("#1F1A17"),
  top: z.string().default("#1E293B"),
  bottom: z.string().default("#0F172A"),
  shoes: z.string().default("#111827"),
  accent: z.string().default("#D4AF37"),
});
export type ColorCustomization = z.infer<typeof ColorCustomizationSchema>;

/**
 * Active Avatar Loadout - defines what items and colors a character has equipped
 */
export const AvatarLoadoutSchema = z.object({
  baseBodyId: z.string().default("curator_base"),
  hairId: z.string().default("hair_pompadour"),
  topId: z.string().default("top_suit"),
  bottomId: z.string().default("bottom_trousers"),
  shoesId: z.string().default("shoes_oxfords"),
  accessoryId: z.string().nullable().default("acc_glasses"),
  colors: ColorCustomizationSchema.default({
    skin: "#E0AC69",
    hair: "#1F1A17",
    top: "#1E293B",
    bottom: "#0F172A",
    shoes: "#111827",
    accent: "#D4AF37",
  }),
});
export type AvatarLoadout = z.infer<typeof AvatarLoadoutSchema>;

/**
 * Catalog Item definition
 */
export const CatalogItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(["body", "hair", "tops", "bottoms", "shoes", "accessories", "emotes"]),
  slot: AvatarSlotSchema,
  modelUrl: z.string(),
  thumbnailUrl: z.string(),
  description: z.string().optional(),
  rarity: z.enum(["common", "rare", "epic", "legendary"]).default("common"),
  isDefault: z.boolean().default(false),
  defaultColors: z.record(z.string()).optional(),
  requiredBones: z.array(z.string()).optional(),
  socketAttachment: z.string().optional(),
});
export type CatalogItem = z.infer<typeof CatalogItemSchema>;

/**
 * Complete Catalog Manifest
 */
export const CatalogManifestSchema = z.object({
  version: z.string(),
  updatedAt: z.string(),
  items: z.array(CatalogItemSchema),
  presets: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string(),
      thumbnailUrl: z.string(),
      loadout: AvatarLoadoutSchema,
    })
  ),
});
export type CatalogManifest = z.infer<typeof CatalogManifestSchema>;

/**
 * User Avatar Profile (for Supabase persistence)
 */
export const AvatarProfileSchema = z.object({
  id: z.string(),
  userId: z.string(),
  displayName: z.string(),
  currentLoadout: AvatarLoadoutSchema,
  unlockedItemIds: z.array(z.string()).default([]),
  savedOutfits: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      loadout: AvatarLoadoutSchema,
    })
  ).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type AvatarProfile = z.infer<typeof AvatarProfileSchema>;

/**
 * Locomotion / Animation State
 */
export const LocomotionStateSchema = z.enum([
  "idle",
  "walk",
  "run",
  "jump",
  "wave",
  "clap",
  "celebrate",
  "bow",
]);
export type LocomotionState = z.infer<typeof LocomotionStateSchema>;

/**
 * Real-time Avatar Multiplayer State (transmitted via Colyseus)
 */
export const MultiplayerAvatarStateSchema = z.object({
  sessionId: z.string(),
  userId: z.string(),
  displayName: z.string(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  rotY: z.number(),
  locomotion: LocomotionStateSchema.default("idle"),
  currentEmote: z.string().nullable().default(null),
  loadout: AvatarLoadoutSchema,
});
export type MultiplayerAvatarState = z.infer<typeof MultiplayerAvatarStateSchema>;
