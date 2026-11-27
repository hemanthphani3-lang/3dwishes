import { Sun, Moon, Volume2, Sparkles, Sliders } from 'lucide-react';
import type { LightingPreset, BackgroundPreset } from '@experience-platform/scene-schema';
import { useStudioStore } from './useStudioStore';

interface PresetOption<T> {
  value: T;
  label: string;
  description: string;
  icon: typeof Sun;
}

const LIGHTING_PRESETS: PresetOption<LightingPreset>[] = [
  {
    value: 'gallery',
    label: 'Gallery Daylight',
    description: 'Clean archival diffuse light simulating skylight domes.',
    icon: Sun,
  },
  {
    value: 'warm',
    label: 'Warm Ivory',
    description: 'Golden ambient glow with soft architectural shadows.',
    icon: Sparkles,
  },
  {
    value: 'dramatic',
    label: 'Dramatic Chiaroscuro',
    description: 'High-contrast focused spotlighting on placed artworks.',
    icon: Sliders,
  },
  {
    value: 'candlelight',
    label: 'Candlelight Vigils',
    description: 'Deep intimate amber illumination for sacred memories.',
    icon: Moon,
  },
  {
    value: 'neutral',
    label: 'Neutral Studio',
    description: 'Balanced uncolored lighting for pure color accuracy.',
    icon: Sun,
  },
];

const BACKGROUND_PRESETS: PresetOption<BackgroundPreset>[] = [
  {
    value: 'warm-ivory',
    label: 'Warm Ivory',
    description: 'Soft warm limestone and travertine atmospheric envelope.',
    icon: Sun,
  },
  {
    value: 'gallery-white',
    label: 'Gallery White',
    description: 'Contemporary bright minimalist gallery ambiance.',
    icon: Sparkles,
  },
  {
    value: 'night-ambient',
    label: 'Night Ambient',
    description: 'Deep indigo evening museum setting.',
    icon: Moon,
  },
  {
    value: 'neutral',
    label: 'Neutral Gray',
    description: 'Subtle slate studio backdrop.',
    icon: Sliders,
  },
];

export function EnvironmentSettingsDrawer() {
  const scene = useStudioStore((s) => s.scene);
  const setLightingPreset = useStudioStore((s) => s.setLightingPreset);
  const setBackground = useStudioStore((s) => s.setBackground);
  const setScene = useStudioStore((s) => s.setScene);

  if (!scene) return null;

  const currentLighting = scene.environment.lightingPreset;
  const currentBackground = scene.environment.background;

  const handleVolumeChange = (vol: number) => {
    setScene({
      ...scene,
      environment: {
        ...scene.environment,
        ambientVolume: vol,
      },
    });
  };

  const handleMusicToggle = (enabled: boolean) => {
    setScene({
      ...scene,
      environment: {
        ...scene.environment,
        musicEnabled: enabled,
      },
    });
  };

  return (
    <div className="flex flex-col h-full bg-ivory-50 text-neutral-800">
      {/* Header */}
      <div className="p-4 border-b border-ivory-200">
        <h2 className="font-serif text-lg font-bold text-neutral-900">Atmosphere & Lighting</h2>
        <p className="text-xs text-neutral-600 mt-0.5">
          Tune the architectural ambiance, lighting temperature, and music.
        </p>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Lighting Preset */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600 mb-2.5">
            Lighting Scheme
          </h3>
          <div className="space-y-2">
            {LIGHTING_PRESETS.map((p) => {
              const isSelected = currentLighting === p.value;
              const Icon = p.icon;
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setLightingPreset(p.value)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    isSelected
                      ? 'bg-white border-terracotta-500 shadow-sm ring-1 ring-terracotta-500/20'
                      : 'bg-white/60 border-ivory-200 hover:bg-white hover:border-ivory-300'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      isSelected ? 'bg-terracotta-50 text-terracotta-700' : 'bg-ivory-100 text-neutral-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-neutral-900">{p.label}</h4>
                    <p className="text-[11px] text-neutral-600 mt-0.5 leading-relaxed">
                      {p.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Background Environment Preset */}
        <div className="pt-4 border-t border-ivory-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600 mb-2.5">
            Atmospheric Background
          </h3>
          <div className="space-y-2">
            {BACKGROUND_PRESETS.map((p) => {
              const isSelected = currentBackground === p.value;
              const Icon = p.icon;
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setBackground(p.value)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    isSelected
                      ? 'bg-white border-terracotta-500 shadow-sm ring-1 ring-terracotta-500/20'
                      : 'bg-white/60 border-ivory-200 hover:bg-white hover:border-ivory-300'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      isSelected ? 'bg-terracotta-50 text-terracotta-700' : 'bg-ivory-100 text-neutral-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-neutral-900">{p.label}</h4>
                    <p className="text-[11px] text-neutral-600 mt-0.5 leading-relaxed">
                      {p.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ambient Soundscape */}
        <div className="pt-4 border-t border-ivory-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600 mb-3">
            Hall Soundscape
          </h3>

          <div className="p-3.5 bg-white rounded-xl border border-ivory-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-800">
                <Volume2 className="w-4 h-4 text-terracotta-700" />
                <span>Ambient Hall Music</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(scene.environment.musicEnabled)}
                onChange={(e) => handleMusicToggle(e.target.checked)}
                className="rounded border-ivory-300 text-terracotta-600 focus:ring-terracotta-500"
              />
            </div>

            {scene.environment.musicEnabled && (
              <div>
                <div className="flex justify-between items-center text-xs text-neutral-600 mb-1">
                  <span>Volume Level</span>
                  <span>{Math.round((scene.environment.ambientVolume ?? 0.5) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={scene.environment.ambientVolume ?? 0.5}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-full accent-terracotta-600"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
