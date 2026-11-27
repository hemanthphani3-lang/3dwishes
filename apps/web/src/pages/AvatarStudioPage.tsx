import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Check,
  RefreshCw,
  User,
  Shirt,
  Scissors,
  ShoppingBag,
  Gem,
  Save,
  Camera,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAvatarEngine } from '@experience-platform/avatar-engine';
import {
  SKIN_TONE_PALETTE,
  HAIR_COLOR_PALETTE,
  CLOTHING_COLOR_PALETTE,
  STUDIO_CAMERA_PRESETS,
  type StudioCameraPreset,
} from '@experience-platform/avatar-config';
import {
  AVATAR_CATALOG,
  getItemsByCategory,
  getCatalogPresets,
} from '@experience-platform/avatar-assets';
import type { CatalogItem } from '@experience-platform/avatar-types';
import { AvatarStudioCanvas } from '../features/avatars/AvatarStudioCanvas';
import { useAuthStore } from '../stores/useAuthStore';

type StudioTab =
  | 'presets'
  | 'skin'
  | 'hair'
  | 'tops'
  | 'bottoms'
  | 'shoes'
  | 'accessories'
  | 'emotes';

const TABS: Array<{ id: StudioTab; label: string; icon: React.ComponentType<any>; camera: StudioCameraPreset }> = [
  { id: 'presets', label: 'Presets', icon: Sparkles, camera: 'FULL_BODY' },
  { id: 'skin', label: 'Skin', icon: User, camera: 'FACE_PORTRAIT' },
  { id: 'hair', label: 'Hair', icon: Scissors, camera: 'FACE_PORTRAIT' },
  { id: 'tops', label: 'Tops', icon: Shirt, camera: 'UPPER_BODY' },
  { id: 'bottoms', label: 'Bottoms', icon: ShoppingBag, camera: 'LOWER_BODY' },
  { id: 'shoes', label: 'Shoes', icon: ShoppingBag, camera: 'FOOTWEAR' },
  { id: 'accessories', label: 'Accs', icon: Gem, camera: 'FACE_PORTRAIT' },
];

function ColorSwatch({
  hex,
  label,
  selected,
  onClick,
}: {
  hex: string;
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      className={`w-9 h-9 rounded-full border-2 transition-all focus:outline-none ${
        selected ? 'border-neutral-900 scale-110 shadow-md ring-2 ring-neutral-900/20' : 'border-white hover:scale-105'
      }`}
      style={{ backgroundColor: hex }}
    />
  );
}

function WardrobeCard({
  item,
  selected,
  onClick,
}: {
  item: CatalogItem;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative p-2 rounded-2xl border-2 text-left transition-all focus:outline-none ${
        selected
          ? 'border-terracotta-500 bg-terracotta-50 shadow-md'
          : 'border-ivory-300 bg-white hover:border-ivory-400'
      }`}
    >
      {selected && (
        <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-terracotta-500 flex items-center justify-center">
          <Check className="w-3 h-3 text-white stroke-[3]" />
        </div>
      )}
      <div
        className="w-full aspect-square rounded-xl bg-ivory-100 mb-2 overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #f8f6f0 0%, #e8e4d8 100%)' }}
      >
        <img
          src={item.thumbnailUrl}
          alt={item.name}
          className="w-full h-full object-contain p-1"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>
      <p className="text-[11px] font-semibold text-neutral-800 leading-tight truncate">{item.name}</p>
      <span
        className={`text-[9px] font-bold uppercase tracking-wide ${
          item.rarity === 'legendary'
            ? 'text-amber-600'
            : item.rarity === 'epic'
            ? 'text-purple-600'
            : item.rarity === 'rare'
            ? 'text-blue-600'
            : 'text-neutral-400'
        }`}
      >
        {item.rarity}
      </span>
    </button>
  );
}

export function AvatarStudioPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const {
    previewLoadout,
    hasUnsavedChanges,
    setPreviewSlot,
    setPreviewColor,
    commitPreview,
    discardPreview,
  } = useAvatarEngine();

  const [activeTab, setActiveTab] = useState<StudioTab>('presets');
  const [cameraPreset, setCameraPreset] = useState<StudioCameraPreset>('FULL_BODY');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [showMobilePanel, setShowMobilePanel] = useState(false);

  const presets = getCatalogPresets();
  const hairItems = getItemsByCategory('hair');
  const topItems = getItemsByCategory('tops');
  const bottomItems = getItemsByCategory('bottoms');
  const shoeItems = getItemsByCategory('shoes');
  const accItems = getItemsByCategory('accessories');

  useEffect(() => {
    const checkLayout = () => {
      const mobile = window.innerWidth < 768;
      const landscape = window.innerWidth > window.innerHeight;
      setIsMobile(mobile);
      setIsLandscape(landscape);
    };
    checkLayout();
    window.addEventListener('resize', checkLayout);
    return () => window.removeEventListener('resize', checkLayout);
  }, []);

  const handleTabChange = useCallback((tab: StudioTab) => {
    setActiveTab(tab);
    const tabDef = TABS.find((t) => t.id === tab);
    if (tabDef) setCameraPreset(tabDef.camera);
    if (isMobile) setShowMobilePanel(true);
  }, [isMobile]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      commitPreview();
      // Persist to backend
      if (user) {
        await fetch(`/api/avatar/loadout`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ loadout: previewLoadout }),
        }).catch(() => { /* non-fatal */ });
      }
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2500);
    } finally {
      setIsSaving(false);
    }
  }, [commitPreview, previewLoadout, user]);
  const renderTabPanel = () => {
    switch (activeTab) {
      case 'presets':
        return (
          <div className="space-y-3">
            <p className="text-xs text-neutral-500 font-medium">Curated Character Presets</p>
            <div className="grid grid-cols-1 gap-3">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setPreviewSlot('baseBodyId', preset.loadout.baseBodyId);
                    setPreviewSlot('hairId', preset.loadout.hairId);
                    setPreviewSlot('topId', preset.loadout.topId);
                    setPreviewSlot('bottomId', preset.loadout.bottomId);
                    setPreviewSlot('shoesId', preset.loadout.shoesId);
                    setPreviewSlot('accessoryId', preset.loadout.accessoryId);
                    // Apply all colors
                    Object.entries(preset.loadout.colors).forEach(([k, v]) => {
                      setPreviewColor(k as keyof typeof preset.loadout.colors, v);
                    });
                  }}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-ivory-300 hover:border-terracotta-400 bg-ivory-50 hover:bg-terracotta-50 transition-all text-left"
                >
                  <div className="w-12 h-12 rounded-xl bg-ivory-200 flex-shrink-0 overflow-hidden">
                    <img
                      src={preset.thumbnailUrl}
                      alt={preset.name}
                      className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-neutral-900">{preset.name}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">{preset.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );

      case 'skin':
        return (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Skin Tone</p>
              <div className="flex flex-wrap gap-3">
                {SKIN_TONE_PALETTE.map((tone) => (
                  <ColorSwatch
                    key={tone.id}
                    hex={tone.hex}
                    label={tone.label}
                    selected={previewLoadout.colors.skin === tone.hex}
                    onClick={() => setPreviewColor('skin', tone.hex)}
                  />
                ))}
              </div>
            </div>
          </div>
        );

      case 'hair':
        return (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Hair Style</p>
              <div className="grid grid-cols-2 gap-2">
                {hairItems.map((item) => (
                  <WardrobeCard
                    key={item.id}
                    item={item}
                    selected={previewLoadout.hairId === item.id}
                    onClick={() => setPreviewSlot('hairId', item.id)}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Hair Color</p>
              <div className="flex flex-wrap gap-3">
                {HAIR_COLOR_PALETTE.map((c) => (
                  <ColorSwatch
                    key={c.id}
                    hex={c.hex}
                    label={c.label}
                    selected={previewLoadout.colors.hair === c.hex}
                    onClick={() => setPreviewColor('hair', c.hex)}
                  />
                ))}
              </div>
            </div>
          </div>
        );

      case 'tops':
        return (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Tops & Outerwear</p>
              <div className="grid grid-cols-2 gap-2">
                {topItems.map((item) => (
                  <WardrobeCard
                    key={item.id}
                    item={item}
                    selected={previewLoadout.topId === item.id}
                    onClick={() => setPreviewSlot('topId', item.id)}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Color</p>
              <div className="flex flex-wrap gap-3">
                {CLOTHING_COLOR_PALETTE.map((c) => (
                  <ColorSwatch
                    key={c.id}
                    hex={c.hex}
                    label={c.label}
                    selected={previewLoadout.colors.top === c.hex}
                    onClick={() => setPreviewColor('top', c.hex)}
                  />
                ))}
              </div>
            </div>
          </div>
        );

      case 'bottoms':
        return (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Bottoms & Trousers</p>
              <div className="grid grid-cols-2 gap-2">
                {bottomItems.map((item) => (
                  <WardrobeCard
                    key={item.id}
                    item={item}
                    selected={previewLoadout.bottomId === item.id}
                    onClick={() => setPreviewSlot('bottomId', item.id)}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Color</p>
              <div className="flex flex-wrap gap-3">
                {CLOTHING_COLOR_PALETTE.map((c) => (
                  <ColorSwatch
                    key={c.id}
                    hex={c.hex}
                    label={c.label}
                    selected={previewLoadout.colors.bottom === c.hex}
                    onClick={() => setPreviewColor('bottom', c.hex)}
                  />
                ))}
              </div>
            </div>
          </div>
        );

      case 'shoes':
        return (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Footwear</p>
              <div className="grid grid-cols-2 gap-2">
                {shoeItems.map((item) => (
                  <WardrobeCard
                    key={item.id}
                    item={item}
                    selected={previewLoadout.shoesId === item.id}
                    onClick={() => setPreviewSlot('shoesId', item.id)}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Color</p>
              <div className="flex flex-wrap gap-3">
                {CLOTHING_COLOR_PALETTE.map((c) => (
                  <ColorSwatch
                    key={c.id}
                    hex={c.hex}
                    label={c.label}
                    selected={previewLoadout.colors.shoes === c.hex}
                    onClick={() => setPreviewColor('shoes', c.hex)}
                  />
                ))}
              </div>
            </div>
          </div>
        );

      case 'accessories':
        return (
          <div className="space-y-5">
            <p className="text-xs font-semibold text-neutral-700 mb-3">Accessories</p>
            <div className="grid grid-cols-2 gap-2">
              {/* None option */}
              <button
                type="button"
                onClick={() => setPreviewSlot('accessoryId', null)}
                className={`p-3 rounded-2xl border-2 text-center text-xs font-semibold transition-all ${
                  previewLoadout.accessoryId === null
                    ? 'border-terracotta-500 bg-terracotta-50 text-terracotta-700'
                    : 'border-ivory-300 bg-white text-neutral-500 hover:border-ivory-400'
                }`}
              >
                None
              </button>
              {accItems.map((item) => (
                <WardrobeCard
                  key={item.id}
                  item={item}
                  selected={previewLoadout.accessoryId === item.id}
                  onClick={() => setPreviewSlot('accessoryId', item.id)}
                />
              ))}
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-3">Accent Color</p>
              <div className="flex flex-wrap gap-3">
                {[
                  { id: 'gold', label: 'Gold', hex: '#D4AF37' },
                  { id: 'silver', label: 'Silver', hex: '#9E9E9E' },
                  { id: 'rose', label: 'Rose Gold', hex: '#B76E79' },
                  { id: 'platinum', label: 'Platinum', hex: '#E5E4E2' },
                  { id: 'bronze', label: 'Bronze', hex: '#CD7F32' },
                  { id: 'black', label: 'Gunmetal', hex: '#2C2C2C' },
                ].map((c) => (
                  <ColorSwatch
                    key={c.id}
                    hex={c.hex}
                    label={c.label}
                    selected={previewLoadout.colors.accent === c.hex}
                    onClick={() => setPreviewColor('accent', c.hex)}
                  />
                ))}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // ============ MOBILE LANDSCAPE LAYOUT ============
  if (isMobile && isLandscape) {
    return (
      <div className="fixed inset-0 bg-neutral-950 flex flex-row overflow-hidden" style={{ touchAction: 'none' }}>
        {/* 3D Preview — left half */}
        <div className="flex-1 relative">
          <AvatarStudioCanvas loadout={previewLoadout} cameraPreset={cameraPreset} autoRotate={!showMobilePanel} />
          {/* Back button */}
          <button
            onClick={() => navigate(-1)}
            className="absolute top-3 left-3 p-2 rounded-full bg-black/50 backdrop-blur-md text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          {/* Panel toggle */}
          <button
            onClick={() => setShowMobilePanel(!showMobilePanel)}
            className="absolute top-3 right-3 p-2 rounded-full bg-black/50 backdrop-blur-md text-white"
          >
            {showMobilePanel ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Customization panel — right side */}
        {showMobilePanel && (
          <div className="w-56 bg-white/95 backdrop-blur-xl flex flex-col overflow-hidden border-l border-ivory-200">
            {/* Tab selector */}
            <div className="flex-shrink-0 p-2 border-b border-ivory-200 overflow-x-auto">
              <div className="flex gap-1">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    className={`flex-shrink-0 px-2 py-1.5 rounded-lg text-[10px] font-semibold transition-all ${
                      activeTab === tab.id ? 'bg-neutral-900 text-white' : 'text-neutral-500'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            {/* Panel content */}
            <div className="flex-1 overflow-y-auto p-3 text-xs">{renderTabPanel()}</div>
            {/* Save footer */}
            <div className="flex-shrink-0 p-2 border-t border-ivory-200 flex gap-2">
              <button
                onClick={discardPreview}
                className="flex-1 py-2 rounded-xl border border-ivory-300 text-xs font-semibold text-neutral-600"
              >
                Reset
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving || !hasUnsavedChanges}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold text-white transition-all ${
                  savedFeedback ? 'bg-emerald-600' : 'bg-terracotta-600 disabled:opacity-40'
                }`}
              >
                {savedFeedback ? '✓ Saved!' : isSaving ? '…' : 'Save'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============ PORTRAIT MOBILE LAYOUT ============
  if (isMobile) {
    return (
      <div className="fixed inset-0 bg-neutral-950 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="flex-shrink-0 flex items-center gap-3 px-4 py-3 bg-neutral-900 border-b border-white/10">
          <button onClick={() => navigate(-1)} className="p-1.5 text-white">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="flex-1 text-sm font-serif font-bold text-white">Avatar Studio</h1>
          <button
            onClick={handleSave}
            disabled={isSaving || !hasUnsavedChanges}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold text-white transition-all ${
              savedFeedback ? 'bg-emerald-600' : 'bg-terracotta-600 disabled:opacity-40'
            }`}
          >
            {savedFeedback ? '✓ Saved' : 'Save'}
          </button>
        </div>

        {/* 3D Preview */}
        <div className="flex-shrink-0 h-56 relative">
          <AvatarStudioCanvas loadout={previewLoadout} cameraPreset={cameraPreset} autoRotate />
        </div>

        {/* Horizontal Tab Scroll */}
        <div className="flex-shrink-0 bg-white border-t border-ivory-200 overflow-x-auto scrollbar-hide">
          <div className="flex px-3 py-2 gap-2 min-w-max">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeTab === tab.id
                      ? 'bg-neutral-900 text-white'
                      : 'bg-ivory-100 text-neutral-600'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel */}
        <div className="flex-1 overflow-y-auto bg-white p-4">{renderTabPanel()}</div>
      </div>
    );
  }

  // ============ DESKTOP LAYOUT ============
  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-950 flex">
      {/* Left sidebar — categories */}
      <div className="flex-shrink-0 w-16 bg-black/40 backdrop-blur-xl border-r border-white/8 flex flex-col items-center py-4 gap-2">
        <button
          onClick={() => navigate(-1)}
          className="p-3 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-all mb-2"
          title="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              title={tab.label}
              className={`p-3 rounded-xl transition-all ${
                activeTab === tab.id
                  ? 'bg-terracotta-600 text-white shadow-lg shadow-terracotta-900/40'
                  : 'text-neutral-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-5 h-5" />
            </button>
          );
        })}
      </div>

      {/* Center — 3D viewport */}
      <div className="flex-1 relative">
        <AvatarStudioCanvas loadout={previewLoadout} cameraPreset={cameraPreset} autoRotate />

        {/* Top HUD */}
        <div className="absolute top-5 left-5 right-5 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/10">
            <Sparkles className="w-4 h-4 text-terracotta-400" />
            <span className="text-sm font-serif font-semibold text-white">Avatar Studio</span>
          </div>
          <div className="flex items-center gap-2 pointer-events-auto">
            {hasUnsavedChanges && (
              <button
                onClick={discardPreview}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/50 backdrop-blur-md border border-white/10 text-xs text-neutral-300 hover:text-white transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={isSaving || !hasUnsavedChanges}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-lg transition-all disabled:opacity-40 ${
                savedFeedback ? 'bg-emerald-600' : 'bg-terracotta-600 hover:bg-terracotta-700'
              }`}
            >
              {savedFeedback ? (
                <>
                  <Check className="w-4 h-4" /> Saved!
                </>
              ) : isSaving ? (
                <>
                  <Save className="w-4 h-4 animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" /> Save Avatar
                </>
              )}
            </button>
          </div>
        </div>

        {/* Camera angles */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 pointer-events-auto">
          {(Object.keys(STUDIO_CAMERA_PRESETS) as StudioCameraPreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setCameraPreset(preset)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                cameraPreset === preset
                  ? 'bg-white text-neutral-900 border-white'
                  : 'bg-black/40 text-neutral-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <Camera className="w-3 h-3 inline mr-1" />
              {preset.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Right sidebar — customization panel */}
      <div className="flex-shrink-0 w-80 bg-white flex flex-col overflow-hidden border-l border-ivory-200 shadow-2xl">
        {/* Header */}
        <div className="flex-shrink-0 p-5 border-b border-ivory-200">
          <h2 className="text-lg font-serif font-bold text-neutral-900 tracking-tight">
            {TABS.find((t) => t.id === activeTab)?.label ?? 'Customize'}
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            Personalize your in-museum identity — changes preview instantly.
          </p>
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto p-5">{renderTabPanel()}</div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 bg-ivory-50 border-t border-ivory-200">
          <div className="flex items-center justify-between text-xs text-neutral-500 mb-3">
            <span>Wardrobe items: {AVATAR_CATALOG.items.length}</span>
            {hasUnsavedChanges && (
              <span className="text-amber-600 font-semibold">● Unsaved changes</span>
            )}
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving || !hasUnsavedChanges}
            className={`w-full py-3 rounded-2xl font-semibold text-sm text-white transition-all shadow-lg disabled:opacity-40 ${
              savedFeedback ? 'bg-emerald-600' : 'bg-terracotta-600 hover:bg-terracotta-700'
            }`}
          >
            {savedFeedback ? '✓ Avatar Saved to Profile' : isSaving ? 'Saving…' : 'Save & Apply Avatar'}
          </button>
        </div>
      </div>
    </div>
  );
}
