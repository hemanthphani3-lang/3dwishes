import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, User, Check, ArrowRight, ShieldCheck } from 'lucide-react';
import type { AvatarConfig } from '@experience-platform/shared-types';

export interface VisitorJoinModalProps {
  isOpen: boolean;
  experienceTitle?: string;
  initialName?: string;
  initialGender?: 'male' | 'female';
  onJoin: (data: {
    displayName: string;
    gender: 'male' | 'female';
    avatarConfig: AvatarConfig;
  }) => void;
}

/**
 * VisitorJoinModal
 * Prompts visitors joining via an experience link for their display name and gender.
 * Sets the authentic 3D VRM model (male or female) as their default avatar,
 * while allowing them to change or customize it anytime inside the gallery.
 */
export function VisitorJoinModal({
  isOpen,
  experienceTitle = '3D Memory Exhibition',
  initialName = '',
  initialGender = 'male',
  onJoin,
}: VisitorJoinModalProps) {
  const [name, setName] = useState(() => {
    if (initialName) return initialName;
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('visitor_name');
      if (stored) return stored;
    }
    return `Visitor ${Math.floor(1000 + Math.random() * 9000)}`;
  });

  const [gender, setGender] = useState<'male' | 'female'>(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('visitor_gender') as 'male' | 'female' | null;
      if (stored === 'male' || stored === 'female') return stored;
    }
    return initialGender;
  });

  if (!isOpen) return null;
  if (typeof document === 'undefined') return null;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const effectiveName = name.trim() || `Visitor ${Math.floor(1000 + Math.random() * 9000)}`;

    const isFemale = gender === 'female';
    const avatarConfig: AvatarConfig = {
      preset: isFemale ? 'avatar-vrm-female' : 'avatar-vrm-male',
      gender: gender,
      vrmUrl: isFemale ? '/avatars/female_avatar.vrm' : '/avatars/male_avatar.vrm',
      hairStyle: 'classic',
      hairColor: isFemale ? '#4A3B32' : '#2C2219',
      clothingPreset: isFemale ? 'jacket' : 'suit',
      clothingColor: isFemale ? '#7C3AED' : '#1E293B',
      skinTone: '#F4D0B4',
      accessories: [],
    };

    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('visitor_name', effectiveName);
        sessionStorage.setItem('visitor_gender', gender);
        sessionStorage.setItem('visitor_avatar_config', JSON.stringify(avatarConfig));
        sessionStorage.setItem('visitor_profile_completed', 'true');
      } catch {}
    }

    onJoin({
      displayName: effectiveName,
      gender,
      avatarConfig,
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-md animate-in fade-in duration-200"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="visitor-modal-title"
        className="relative z-10 w-full max-w-lg bg-white border border-ivory-200 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 overflow-hidden"
      >
        {/* Top Header Badge */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-terracotta-50 text-terracotta-700 border border-terracotta-200 flex items-center justify-center shrink-0 shadow-xs">
            <Sparkles className="w-6 h-6 text-terracotta-600 animate-pulse" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-terracotta-600 bg-terracotta-50 px-2 py-0.5 rounded-full border border-terracotta-200">
              Visitor Welcome
            </span>
            <h2 id="visitor-modal-title" className="font-serif text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight mt-1">
              Join Exhibition
            </h2>
            <p className="text-xs text-neutral-500 font-serif line-clamp-1">
              {experienceTitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 1. Name Input Field */}
          <div className="space-y-1.5 text-left">
            <label htmlFor="visitor-name-input" className="block text-xs font-semibold text-neutral-800 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-terracotta-600" />
              <span>Your Display Name</span>
            </label>
            <input
              id="visitor-name-input"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Hunter"
              maxLength={25}
              className="w-full px-4 py-2.5 rounded-xl border border-ivory-300 bg-ivory-50/50 text-neutral-900 text-sm font-medium focus:outline-hidden focus:border-terracotta-500 focus:bg-white focus:ring-2 focus:ring-terracotta-500/20 transition-all shadow-xs"
            />
            <p className="text-[11px] text-neutral-400">
              Other visitors in the museum will see this name above your avatar.
            </p>
          </div>

          {/* 2. Gender Selection Cards (Sets default Male/Female VRM Avatar) */}
          <div className="space-y-2 text-left">
            <label className="block text-xs font-semibold text-neutral-800">
              Select Gender & 3D VRM Avatar
            </label>
            <p className="text-[11px] text-neutral-500">
              Choose your gender to equip your realistic 3D VRM avatar model.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              {/* Male Option Card */}
              <button
                type="button"
                onClick={() => setGender('male')}
                className={`relative p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                  gender === 'male'
                    ? 'border-terracotta-600 bg-terracotta-50/60 shadow-md ring-2 ring-terracotta-500/20'
                    : 'border-ivory-200 bg-white hover:border-ivory-300 hover:bg-ivory-50/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-sm shadow-xs">
                    ♂
                  </div>
                  {gender === 'male' && (
                    <span className="w-5 h-5 rounded-full bg-terracotta-600 text-white flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="mt-3">
                  <div className="flex items-center gap-1.5">
                    <span className="font-serif font-bold text-sm text-neutral-900">Male</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.2 bg-blue-50 text-blue-700 rounded border border-blue-200">
                      VRM
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-1 leading-snug">
                    Male VRM 3D avatar with Free Fire athletic motion
                  </p>
                </div>
              </button>

              {/* Female Option Card */}
              <button
                type="button"
                onClick={() => setGender('female')}
                className={`relative p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                  gender === 'female'
                    ? 'border-terracotta-600 bg-terracotta-50/60 shadow-md ring-2 ring-terracotta-500/20'
                    : 'border-ivory-200 bg-white hover:border-ivory-300 hover:bg-ivory-50/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-bold text-sm shadow-xs">
                    ♀
                  </div>
                  {gender === 'female' && (
                    <span className="w-5 h-5 rounded-full bg-terracotta-600 text-white flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="mt-3">
                  <div className="flex items-center gap-1.5">
                    <span className="font-serif font-bold text-sm text-neutral-900">Female</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.2 bg-purple-50 text-purple-700 rounded border border-purple-200">
                      VRM
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-1 leading-snug">
                    Female VRM 3D avatar with Free Fire athletic motion
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* 3. Helpful Notification Note */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-left">
            <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              Based on your selection, your default avatar will be set to the <strong>{gender === 'female' ? 'Female' : 'Male'} VRM model</strong>. You can customize your outfit or change models anytime using the <span className="font-semibold underline">Avatar</span> button in the museum HUD.
            </p>
          </div>

          {/* 4. Submit & Enter Gallery Button */}
          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-2xl bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-sm shadow-lg shadow-terracotta-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
          >
            <span>Enter Gallery & Explore</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}
