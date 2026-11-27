import { describe, it, expect, beforeEach } from 'vitest';
import { useAvatarEngine } from '@experience-platform/avatar-engine';
import { AVATAR_CATALOG, getItemsByCategory, getCatalogPresets } from '@experience-platform/avatar-assets';
import { CANONICAL_BONES, ATTACHMENT_SOCKETS, STUDIO_CAMERA_PRESETS } from '@experience-platform/avatar-config';

describe('Avatar Engine & Studio Architecture', () => {
  beforeEach(() => {
    useAvatarEngine.getState().discardPreview();
  });

  it('provides a valid centralized asset catalog with modular wardrobe categories', () => {
    expect(AVATAR_CATALOG.items.length).toBeGreaterThanOrEqual(9);
    expect(AVATAR_CATALOG.presets.length).toBeGreaterThanOrEqual(3);

    const hairItems = getItemsByCategory('hair');
    expect(hairItems.length).toBeGreaterThanOrEqual(2);

    const topItems = getItemsByCategory('tops');
    expect(topItems.length).toBeGreaterThanOrEqual(2);

    const bottomItems = getItemsByCategory('bottoms');
    expect(bottomItems.length).toBeGreaterThanOrEqual(2);

    const shoeItems = getItemsByCategory('shoes');
    expect(shoeItems.length).toBeGreaterThanOrEqual(2);

    const accItems = getItemsByCategory('accessories');
    expect(accItems.length).toBeGreaterThanOrEqual(1);
  });

  it('conforms to the canonical mm_humanoid_v1 skeleton standard', () => {
    expect(CANONICAL_BONES).toContain('Root');
    expect(CANONICAL_BONES).toContain('Hips');
    expect(CANONICAL_BONES).toContain('Head');
    expect(CANONICAL_BONES).toContain('LeftHand');
    expect(CANONICAL_BONES).toContain('RightFoot');
    expect(CANONICAL_BONES.length).toBe(25);
  });

  it('defines valid accessory attachment sockets and studio camera presets', () => {
    expect(ATTACHMENT_SOCKETS.HEAD_EYES.bone).toBe('Head');
    expect(ATTACHMENT_SOCKETS.LEFT_WRIST.bone).toBe('LeftHand');

    expect(STUDIO_CAMERA_PRESETS.FULL_BODY).toBeDefined();
    expect(STUDIO_CAMERA_PRESETS.FACE_PORTRAIT).toBeDefined();
    expect(STUDIO_CAMERA_PRESETS.UPPER_BODY).toBeDefined();
    expect(STUDIO_CAMERA_PRESETS.LOWER_BODY).toBeDefined();
    expect(STUDIO_CAMERA_PRESETS.FOOTWEAR).toBeDefined();
  });

  it('manages state, preview changes, commit, and discard in useAvatarEngine', () => {
    const store = useAvatarEngine.getState();
    expect(store.hasUnsavedChanges).toBe(false);

    // Change slot
    store.setPreviewSlot('topId', 'top_hoodie');
    expect(useAvatarEngine.getState().hasUnsavedChanges).toBe(true);
    expect(useAvatarEngine.getState().previewLoadout.topId).toBe('top_hoodie');
    expect(useAvatarEngine.getState().activeLoadout.topId).not.toBe('top_hoodie');

    // Change color
    store.setPreviewColor('top', '#FF5733');
    expect(useAvatarEngine.getState().previewLoadout.colors.top).toBe('#FF5733');

    // Discard preview
    store.discardPreview();
    expect(useAvatarEngine.getState().hasUnsavedChanges).toBe(false);
    expect(useAvatarEngine.getState().previewLoadout.topId).toBe(useAvatarEngine.getState().activeLoadout.topId);

    // Commit preview
    store.setPreviewSlot('hairId', 'hair_crop');
    store.commitPreview();
    expect(useAvatarEngine.getState().hasUnsavedChanges).toBe(false);
    expect(useAvatarEngine.getState().activeLoadout.hairId).toBe('hair_crop');
  });

  it('loads and applies catalog presets', () => {
    const presets = getCatalogPresets();
    expect(presets.length).toBeGreaterThanOrEqual(3);

    const seniorCurator = presets.find((p) => p.id === 'preset_senior_curator');
    expect(seniorCurator).toBeDefined();
    expect(seniorCurator?.loadout.topId).toBe('top_suit');
    expect(seniorCurator?.loadout.accessoryId).toBe('acc_glasses');

    useAvatarEngine.getState().restoreLoadout(seniorCurator!.loadout);
    expect(useAvatarEngine.getState().activeLoadout.topId).toBe('top_suit');
  });
});
