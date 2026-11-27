import rawCatalog from "./catalog.json";
import {
  CatalogManifest,
  CatalogItem,
  AvatarLoadout,
  AvatarSlot,
} from "@experience-platform/avatar-types";

export const AVATAR_CATALOG: CatalogManifest = rawCatalog as unknown as CatalogManifest;

export const DEFAULT_AVATAR_LOADOUT: AvatarLoadout = {
  baseBodyId: "curator_base",
  hairId: "hair_pompadour",
  topId: "top_suit",
  bottomId: "bottom_trousers",
  shoesId: "shoes_oxfords",
  accessoryId: "acc_glasses",
  colors: {
    skin: "#E0AC69",
    hair: "#1F1A17",
    top: "#0F172A",
    bottom: "#1E293B",
    shoes: "#111827",
    accent: "#D4AF37",
  },
};

export function getCatalogItem(id: string): CatalogItem | undefined {
  return AVATAR_CATALOG.items.find((item) => item.id === id);
}

export function getItemsBySlot(slot: AvatarSlot): CatalogItem[] {
  return AVATAR_CATALOG.items.filter((item) => item.slot === slot);
}

export function getItemsByCategory(category: string): CatalogItem[] {
  return AVATAR_CATALOG.items.filter((item) => item.category === category);
}

export function getCatalogPresets() {
  return AVATAR_CATALOG.presets;
}
