import { useState, useEffect, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { X, Sparkles, Check, User } from 'lucide-react';
import type { AvatarConfig } from '@experience-platform/shared-types';
import { APPROVED_AVATAR_OPTIONS, DEFAULT_AVATAR_CONFIG } from '@experience-platform/validation';
import { AvatarMesh } from './AvatarMesh';
import { preloadVRM } from './VRMAvatarRenderer';

export interface AvatarCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig?: AvatarConfig;
  onSave: (config: AvatarConfig) => void;
  isCurator?: boolean;
}

/**
 * In-Experience 3D Avatar Customizer Modal
 * Allows visitors and curators to customize their appearance live inside the experience.
 */
export function AvatarCustomizerModal({
  isOpen,
  onClose,
  currentConfig = DEFAULT_AVATAR_CONFIG,
  onSave,
  isCurator = false,
}: AvatarCustomizerModalProps) {
  const [config, setConfig] = useState<AvatarConfig>(currentConfig);
  const [activeTab, setActiveTab] = useState<'style' | 'hair' | 'clothing' | 'accessories'>('style');
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (isOpen) {
      preloadVRM('/avatars/male_avatar.vrm').catch(() => {});
      preloadVRM('/avatars/female_avatar.vrm').catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;
  if (typeof document === 'undefined') return null;

  const handleSave = () => {
    setSavedFeedback(true);
    onSave(config);
    onClose();
  };

  const toggleAccessory = (accId: string) => {
    const current = config.accessories || [];
    if (current.includes(accId)) {
      setConfig({ ...config, accessories: current.filter((id) => id !== accId) });
    } else {
      if (current.length < 3) {
        setConfig({ ...config, accessories: [...current, accId] });
      }
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-neutral-950/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-3xl bg-white border border-ivory-300 rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
      >
        {/* Close Button */}
        <button
          type="button"
          data-testid="close-avatar-modal"
          aria-label="Close avatar customizer"
          onClick={() => {
            onClose();
          }}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/80 hover:bg-ivory-100 text-neutral-600 hover:text-neutral-900 border border-ivory-200 shadow-sm transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Column: 3D Live Interactive Preview */}
        <div className="w-full md:w-5/12 h-64 md:h-auto bg-gradient-to-b from-ivory-100 to-ivory-200 relative flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-ivory-200">
          <div className="absolute top-4 left-4 z-10 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-ivory-300 text-[11px] font-semibold text-neutral-700 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>3D Avatar Preview</span>
          </div>

          <div className="w-full h-full min-h-[240px]">
            <Canvas
              camera={{ position: [0, 1.4, 2.5], fov: 45 }}
              gl={{ antialias: true, alpha: true }}
            >
              <ambientLight intensity={1.2} />
              <directionalLight position={[2, 3, 2]} intensity={1.5} />
              <pointLight position={[-2, 1, -1]} intensity={0.5} />
              <Suspense fallback={null}>
                <group position={[0, -0.2, 0]}>
                  <AvatarMesh
                    avatarConfig={config}
                    isCurator={isCurator}
                    animationState="idle"
                  />
                </group>
                <OrbitControls
                  enablePan={false}
                  enableZoom={false}
                  minPolarAngle={Math.PI / 3}
                  maxPolarAngle={Math.PI / 1.8}
                  target={[0, 1.0, 0]}
                  autoRotate
                  autoRotateSpeed={2.5}
                />
              </Suspense>
            </Canvas>
          </div>

          <div className="absolute bottom-3 text-[10px] text-neutral-400 font-serif italic pointer-events-none">
            Drag to rotate avatar
          </div>
        </div>

        {/* Right Column: Customization Controls */}
        <div className="w-full md:w-7/12 flex flex-col min-h-0 bg-white">
          {/* Header */}
          <div className="p-5 border-b border-ivory-200">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-terracotta-600" />
              <h2 className="font-serif text-lg font-bold text-neutral-900 tracking-tight">
                Customize 3D Persona
              </h2>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Select your persona, hairstyle, outfit, and accessories seen by other visitors.
            </p>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-1.5 mt-4 p-1 bg-ivory-100 rounded-xl border border-ivory-200">
              {(
                [
                  { id: 'style', label: 'Persona' },
                  { id: 'hair', label: 'Hair' },
                  { id: 'clothing', label: 'Outfit' },
                  { id: 'accessories', label: 'Accessories' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === tab.id
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content Panels */}
          <div className="flex-1 p-5 overflow-y-auto space-y-5 text-xs">
            {/* TAB: Persona & Skin */}
            {activeTab === 'style' && (
              <div className="space-y-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-2">Base Persona</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {APPROVED_AVATAR_OPTIONS.presets.map((preset) => {
                      const isVRM = preset.id === 'avatar-vrm-male' || preset.id === 'avatar-vrm-female';
                      const active = config.preset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              preset: preset.id,
                              vrmUrl:
                                preset.id === 'avatar-vrm-female'
                                  ? '/avatars/female_avatar.vrm'
                                  : preset.id === 'avatar-vrm-male'
                                    ? '/avatars/male_avatar.vrm'
                                    : undefined,
                              gender:
                                preset.id === 'avatar-vrm-female'
                                  ? 'female'
                                  : preset.id === 'avatar-vrm-male'
                                    ? 'male'
                                    : undefined,
                            })
                          }
                          className={`p-3 rounded-xl border text-left font-medium transition-all flex items-center justify-between ${
                            active
                              ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                              : 'bg-ivory-50 text-neutral-700 border-ivory-300 hover:border-ivory-400'
                          }`}
                        >
                          <div className="font-semibold text-xs">{preset.label}</div>
                          {isVRM && (
                            <span
                              className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-bold ${
                                active ? 'bg-amber-400 text-black' : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              VRM
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 mb-2">Skin Tone</label>
                  <div className="flex flex-wrap gap-2.5">
                    {APPROVED_AVATAR_OPTIONS.skinTones.map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setConfig({ ...config, skinTone: tone })}
                        className={`w-9 h-9 rounded-full border-2 transition-transform ${
                          config.skinTone === tone
                            ? 'border-neutral-900 scale-110 shadow-sm'
                            : 'border-white hover:scale-105'
                        }`}
                        style={{ backgroundColor: tone }}
                        title={tone}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: Hair Style & Color */}
            {activeTab === 'hair' && (
              <div className="space-y-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-2">Hair Style</label>
                  <div className="grid grid-cols-2 gap-2">
                    {APPROVED_AVATAR_OPTIONS.hairStyles.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setConfig({ ...config, hairStyle: style.id })}
                        className={`p-2.5 rounded-xl border text-left font-medium transition-all ${
                          config.hairStyle === style.id
                            ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                            : 'bg-ivory-50 text-neutral-700 border-ivory-300 hover:border-ivory-400'
                        }`}
                      >
                        {style.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 mb-2">Hair Color</label>
                  <div className="flex flex-wrap gap-2.5">
                    {APPROVED_AVATAR_OPTIONS.hairColors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setConfig({ ...config, hairColor: color })}
                        className={`w-9 h-9 rounded-full border-2 transition-transform ${
                          config.hairColor === color
                            ? 'border-neutral-900 scale-110 shadow-sm'
                            : 'border-white hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: Outfit & Colors */}
            {activeTab === 'clothing' && (
              <div className="space-y-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-2">Clothing Style</label>
                  <div className="grid grid-cols-2 gap-2">
                    {APPROVED_AVATAR_OPTIONS.clothingPresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setConfig({ ...config, clothingPreset: preset.id })}
                        className={`p-2.5 rounded-xl border text-left font-medium transition-all ${
                          config.clothingPreset === preset.id
                            ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                            : 'bg-ivory-50 text-neutral-700 border-ivory-300 hover:border-ivory-400'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 mb-2">Outfit Color</label>
                  <div className="flex flex-wrap gap-2.5">
                    {APPROVED_AVATAR_OPTIONS.clothingColors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setConfig({ ...config, clothingColor: color })}
                        className={`w-9 h-9 rounded-full border-2 transition-transform ${
                          config.clothingColor === color
                            ? 'border-neutral-900 scale-110 shadow-sm'
                            : 'border-white hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: Accessories */}
            {activeTab === 'accessories' && (
              <div className="space-y-3">
                <label className="block font-semibold text-neutral-800">
                  Select Accessories (Up to 3)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {APPROVED_AVATAR_OPTIONS.accessories.map((acc) => {
                    const isChecked = (config.accessories || []).includes(acc.id);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => toggleAccessory(acc.id)}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                          isChecked
                            ? 'bg-terracotta-50 border-terracotta-400 text-terracotta-900 shadow-xs'
                            : 'bg-ivory-50 border-ivory-300 text-neutral-700 hover:border-ivory-400'
                        }`}
                      >
                        <span className="font-medium text-xs">{acc.label}</span>
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                            isChecked
                              ? 'bg-terracotta-600 border-terracotta-600 text-white'
                              : 'border-ivory-400 bg-white'
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer Bar */}
          <div className="p-4 bg-ivory-50 border-t border-ivory-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors"
              >
                Cancel
              </button>
              <a
                href="/avatar-studio"
                className="px-3 py-2 text-xs font-semibold text-terracotta-600 hover:text-terracotta-700 flex items-center gap-1 transition-colors"
              >
                <span>Full Studio</span>
                <span>→</span>
              </a>
            </div>

            <button
              type="button"
              data-testid="save-avatar-btn"
              onClick={handleSave}
              className={`px-5 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer ${
                savedFeedback
                  ? 'bg-emerald-600 text-white'
                  : 'bg-terracotta-600 hover:bg-terracotta-700 text-white'
              }`}
            >
              {savedFeedback ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Applied to Gallery!</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Save &amp; Update Avatar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
