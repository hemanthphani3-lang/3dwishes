import { useRef, useState } from 'react';
import { Sun, Moon, Volume2, Sparkles, Sliders, Music, Upload, Link2, Trash2, CheckCircle2 } from 'lucide-react';
import type { LightingPreset, BackgroundPreset } from '@experience-platform/scene-schema';
import { useStudioStore } from './useStudioStore';
import { extractYouTubeVideoId } from '../audio/MuseumMusicPlayer';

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

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [musicError, setMusicError] = useState<string | null>(null);

  if (!scene) return null;

  const currentLighting = scene.environment.lightingPreset;
  const currentBackground = scene.environment.background;
  const musicSourceType = scene.environment.musicSourceType || (scene.environment.musicUrl && extractYouTubeVideoId(scene.environment.musicUrl) ? 'youtube' : 'mp3');

  const updateEnvironment = (patch: Partial<typeof scene.environment>) => {
    setScene({
      ...scene,
      environment: {
        ...scene.environment,
        ...patch,
      },
    });
  };

  const handleVolumeChange = (vol: number) => {
    updateEnvironment({ ambientVolume: vol });
  };

  const handleMusicToggle = (enabled: boolean) => {
    updateEnvironment({ musicEnabled: enabled });
  };

  const handleSourceTypeChange = (type: 'mp3' | 'youtube') => {
    setMusicError(null);
    updateEnvironment({ musicSourceType: type });
  };

  const handleMp3Upload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMusicError(null);

    if (file.size > 15 * 1024 * 1024) {
      setMusicError('Audio file must be smaller than 15 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : undefined;
      if (result) {
        updateEnvironment({
          musicEnabled: true,
          musicSourceType: 'mp3',
          musicDataUrl: result,
          musicUrl: undefined,
          musicTitle: file.name,
        });
      }
    };
    reader.onerror = () => {
      setMusicError('Could not read the selected audio file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleYouTubeUrlChange = (url: string) => {
    setMusicError(null);
    updateEnvironment({
      musicSourceType: 'youtube',
      musicUrl: url,
      musicDataUrl: undefined,
      musicTitle: url.trim() ? 'YouTube Ambient Track' : undefined,
    });
  };

  const handleClearMusic = () => {
    setMusicError(null);
    updateEnvironment({
      musicUrl: undefined,
      musicDataUrl: undefined,
      musicTitle: undefined,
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
              <div className="space-y-3 pt-1">
                {/* Source Type Tabs */}
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-ivory-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleSourceTypeChange('mp3')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all ${
                      musicSourceType === 'mp3'
                        ? 'bg-white text-terracotta-700 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <Music className="w-3.5 h-3.5" />
                    <span>MP3 File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSourceTypeChange('youtube')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all ${
                      musicSourceType === 'youtube'
                        ? 'bg-white text-terracotta-700 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>YouTube Link</span>
                  </button>
                </div>

                {/* MP3 File Upload */}
                {musicSourceType === 'mp3' && (
                  <div className="space-y-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".mp3,audio/mpeg,audio/*"
                      onChange={handleMp3Upload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-2 px-3 rounded-lg border border-dashed border-terracotta-300 bg-terracotta-50/50 hover:bg-terracotta-50 text-terracotta-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{scene.environment.musicDataUrl ? 'Replace MP3 File' : 'Upload MP3 Audio'}</span>
                    </button>

                    {scene.environment.musicDataUrl && (
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-800">
                        <div className="flex items-center gap-1.5 truncate">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate font-medium">
                            {scene.environment.musicTitle || 'Uploaded MP3'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleClearMusic}
                          className="text-neutral-500 hover:text-red-600 p-0.5"
                          title="Remove track"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* YouTube Link Input */}
                {musicSourceType === 'youtube' && (
                  <div className="space-y-2">
                    <div className="relative">
                      <input
                        type="url"
                        value={scene.environment.musicUrl || ''}
                        onChange={(e) => handleYouTubeUrlChange(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full px-3 py-2 pr-8 rounded-lg border border-ivory-300 bg-ivory-50/50 text-xs text-neutral-900 focus:outline-hidden focus:border-terracotta-500 focus:bg-white"
                      />
                      {scene.environment.musicUrl && (
                        <button
                          type="button"
                          onClick={handleClearMusic}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-red-600"
                          title="Clear link"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {scene.environment.musicUrl && (
                      <div className="text-[11px]">
                        {extractYouTubeVideoId(scene.environment.musicUrl) ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            YouTube audio ready
                          </span>
                        ) : (
                          <span className="text-amber-700">
                            Enter a valid YouTube video URL (youtube.com/watch?v=... or youtu.be/...)
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {musicError && (
                  <p className="text-[11px] text-red-600 font-medium">{musicError}</p>
                )}

                {/* Volume Slider */}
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
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
