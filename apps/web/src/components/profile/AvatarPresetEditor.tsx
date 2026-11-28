import type { AvatarConfig } from '@experience-platform/shared-types';
import { APPROVED_AVATAR_OPTIONS } from '@experience-platform/validation';

export interface AvatarPresetEditorProps {
  value: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
}

export function AvatarPresetEditor({ value, onChange }: AvatarPresetEditorProps) {
  const selectedPreset =
    APPROVED_AVATAR_OPTIONS.presets.find((p) => p.id === value.preset) ??
    APPROVED_AVATAR_OPTIONS.presets[0];

  const toggleAccessory = (accessoryId: string) => {
    const current = value.accessories ?? [];
    if (current.includes(accessoryId)) {
      onChange({
        ...value,
        accessories: current.filter((item) => item !== accessoryId),
      });
    } else if (current.length < 3) {
      onChange({
        ...value,
        accessories: [...current, accessoryId],
      });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Live Stylized Avatar Preview */}
      <div className="lg:col-span-5 bg-ivory-200/70 border border-ivory-300 rounded-xl p-6 flex flex-col items-center text-center">
        <div className="relative h-36 w-36 rounded-full bg-ivory-50 border border-ivory-400 shadow-soft flex items-center justify-center overflow-hidden mb-4">
          {/* Stylized 2D architectural silhouette representing avatar palette */}
          <div className="relative flex flex-col items-center">
            <div
              className="h-6 w-12 rounded-t-full -mb-2 z-10"
              style={{ backgroundColor: value.hairColor }}
              aria-label="Hair color preview"
            />
            <div
              className="h-12 w-12 rounded-full border border-charcoal-900/10 z-0"
              style={{ backgroundColor: value.skinTone }}
              aria-label="Skin tone preview"
            />
            <div
              className="h-14 w-20 rounded-t-2xl -mt-1 border border-charcoal-900/10"
              style={{ backgroundColor: value.clothingColor }}
              aria-label="Clothing color preview"
            />
          </div>
        </div>
        <h4 className="font-serif text-lg font-semibold text-charcoal-900">
          {selectedPreset.label}
        </h4>
        <p className="text-xs text-charcoal-500 mt-1">
          Preset appearance validated for multiplayer experiences
        </p>
        {(value.accessories?.length ?? 0) > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5 mt-3">
            {value.accessories?.map((acc) => {
              const label =
                APPROVED_AVATAR_OPTIONS.accessories.find((a) => a.id === acc)?.label ?? acc;
              return (
                <span
                  key={acc}
                  className="text-[11px] px-2 py-0.5 rounded-full bg-ivory-50 border border-ivory-300 text-charcoal-700"
                >
                  {label}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="lg:col-span-7 space-y-5">
        <div>
          <label className="block text-sm font-medium text-charcoal-800 mb-2">
            Character Preset
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {APPROVED_AVATAR_OPTIONS.presets.map((preset) => {
              const active = value.preset === preset.id;
              const isVRM = preset.id === 'avatar-vrm-male' || preset.id === 'avatar-vrm-female';
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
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
                  className={[
                    'px-3 py-2.5 rounded-lg border text-left text-xs font-medium transition-all flex items-center justify-between',
                    active
                      ? 'bg-charcoal-900 text-ivory-50 border-charcoal-900 shadow-soft'
                      : 'bg-ivory-50 text-charcoal-800 border-ivory-300 hover:border-ivory-500',
                  ].join(' ')}
                >
                  <span>{preset.label}</span>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="avatar-hair-style"
              className="block text-sm font-medium text-charcoal-800 mb-1.5"
            >
              Hair Style
            </label>
            <select
              id="avatar-hair-style"
              value={value.hairStyle}
              onChange={(e) => onChange({ ...value, hairStyle: e.target.value })}
              className="w-full h-10 px-3 rounded-md bg-ivory-50 border border-ivory-400 text-sm text-charcoal-900 focus:outline-none focus:border-accent-bronze"
            >
              {APPROVED_AVATAR_OPTIONS.hairStyles.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="avatar-clothing-preset"
              className="block text-sm font-medium text-charcoal-800 mb-1.5"
            >
              Attire Preset
            </label>
            <select
              id="avatar-clothing-preset"
              value={value.clothingPreset}
              onChange={(e) => onChange({ ...value, clothingPreset: e.target.value })}
              className="w-full h-10 px-3 rounded-md bg-ivory-50 border border-ivory-400 text-sm text-charcoal-900 focus:outline-none focus:border-accent-bronze"
            >
              {APPROVED_AVATAR_OPTIONS.clothingPresets.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Swatch Rows */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SwatchGroup
            label="Skin Tone"
            colors={APPROVED_AVATAR_OPTIONS.skinTones}
            selected={value.skinTone}
            onSelect={(color) => onChange({ ...value, skinTone: color })}
          />
          <SwatchGroup
            label="Hair Color"
            colors={APPROVED_AVATAR_OPTIONS.hairColors}
            selected={value.hairColor}
            onSelect={(color) => onChange({ ...value, hairColor: color })}
          />
          <SwatchGroup
            label="Attire Color"
            colors={APPROVED_AVATAR_OPTIONS.clothingColors}
            selected={value.clothingColor}
            onSelect={(color) => onChange({ ...value, clothingColor: color })}
          />
        </div>

        <div>
          <span className="block text-sm font-medium text-charcoal-800 mb-2">
            Optional Accessories (up to 3)
          </span>
          <div className="flex flex-wrap gap-2">
            {APPROVED_AVATAR_OPTIONS.accessories.map((acc) => {
              const active = value.accessories?.includes(acc.id) ?? false;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => toggleAccessory(acc.id)}
                  className={[
                    'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                    active
                      ? 'bg-accent-bronze text-white border-accent-bronze'
                      : 'bg-ivory-50 text-charcoal-700 border-ivory-300 hover:border-ivory-500',
                  ].join(' ')}
                >
                  {acc.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function SwatchGroup({
  label,
  colors,
  selected,
  onSelect,
}: {
  label: string;
  colors: readonly string[];
  selected: string;
  onSelect: (color: string) => void;
}) {
  return (
    <div>
      <span className="block text-xs font-medium text-charcoal-700 mb-2">{label}</span>
      <div className="flex flex-wrap gap-2">
        {colors.map((hex) => {
          const isSelected = selected.toLowerCase() === hex.toLowerCase();
          return (
            <button
              key={hex}
              type="button"
              onClick={() => onSelect(hex)}
              aria-label={`${label} ${hex}`}
              aria-pressed={isSelected}
              className={[
                'h-6 w-6 rounded-full border transition-transform',
                isSelected
                  ? 'ring-2 ring-accent-bronze ring-offset-2 ring-offset-ivory-50 scale-110 border-charcoal-900'
                  : 'border-charcoal-900/20 hover:scale-105',
              ].join(' ')}
              style={{ backgroundColor: hex }}
            />
          );
        })}
      </div>
    </div>
  );
}
