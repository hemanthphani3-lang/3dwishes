import {
  X,
  Image as ImageIcon,
  BookOpen,
  Volume2,
  Sparkles,
  Info,
  Calendar,
} from 'lucide-react';
import type { SceneObject } from '@experience-platform/scene-schema';

interface ExhibitInspectionModalProps {
  object: SceneObject | null;
  onClose: () => void;
}

export function ExhibitInspectionModal({ object, onClose }: ExhibitInspectionModalProps) {
  if (!object) return null;

  const content = object.content as Record<string, any>;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-ivory-50 text-neutral-900 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-ivory-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-white/80 border-b border-ivory-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-terracotta-100 text-terracotta-700 flex items-center justify-center">
              {object.type === 'photo-frame' && <ImageIcon className="w-4 h-4" />}
              {object.type === 'text-plaque' && <BookOpen className="w-4 h-4" />}
              {object.type === 'memory-wall' && <ImageIcon className="w-4 h-4" />}
              {object.type === 'audio-player' && <Volume2 className="w-4 h-4" />}
              {object.type === 'welcome-board' && <Info className="w-4 h-4" />}
              {object.type === 'decorative-object' && <Sparkles className="w-4 h-4" />}
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-widest font-semibold text-terracotta-700">
                Museum Exhibit Inspection
              </span>
              <h2 className="text-sm font-bold font-serif text-neutral-900">
                {content.caption ||
                  content.welcomeTitle ||
                  content.trackTitle ||
                  content.title ||
                  object.type.replace('-', ' ').toUpperCase()}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close exhibit inspection"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-ivory-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* PHOTO FRAME EXHIBIT */}
          {object.type === 'photo-frame' && (
            <div className="space-y-4">
              <div className="relative aspect-4/3 rounded-xl bg-ivory-200 border-4 border-ivory-100 shadow-inner overflow-hidden flex items-center justify-center">
                {content.imageUrl ? (
                  <img
                    src={content.imageUrl}
                    alt={content.caption || 'Archival photograph'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-neutral-400 p-8 text-center">
                    <ImageIcon className="w-12 h-12 stroke-[1.2]" />
                    <span className="text-xs font-serif italic text-neutral-500">
                      Archival photograph preserved in museum memory collection
                    </span>
                  </div>
                )}
              </div>

              {content.caption && (
                <div className="space-y-1">
                  <h3 className="font-serif text-lg font-bold text-neutral-900">
                    {content.caption}
                  </h3>
                  {content.year && (
                    <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
                      <Calendar className="w-3.5 h-3.5" />
                      {content.year}
                    </span>
                  )}
                </div>
              )}

              {content.description && (
                <p className="text-xs text-neutral-700 leading-relaxed font-serif bg-white p-3.5 rounded-xl border border-ivory-200 shadow-2xs">
                  {content.description}
                </p>
              )}
            </div>
          )}

          {/* TEXT PLAQUE EXHIBIT */}
          {object.type === 'text-plaque' && (
            <div className="p-6 rounded-xl bg-white border border-ivory-200 shadow-xs space-y-4 font-serif text-center">
              <div className="w-10 h-0.5 bg-terracotta-500 mx-auto" />
              {content.title && (
                <h3 className="text-xl font-bold text-neutral-900 tracking-tight">
                  {content.title}
                </h3>
              )}
              <p className="text-sm text-neutral-700 leading-relaxed italic px-4">
                &ldquo;{content.body || content.text || 'A quiet thought etched into the halls of memory.'}&rdquo;
              </p>
              {content.author && (
                <div className="text-xs text-terracotta-700 font-sans uppercase tracking-wider font-semibold pt-2">
                  — {content.author}
                </div>
              )}
            </div>
          )}

          {/* MEMORY WALL EXHIBIT */}
          {object.type === 'memory-wall' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(content.photoAssetIds || [1, 2, 3, 4]).map((_: any, i: number) => (
                  <div
                    key={i}
                    className="aspect-square bg-ivory-200 rounded-lg border-2 border-white shadow-2xs flex items-center justify-center p-3 text-center"
                  >
                    <span className="text-xs font-serif text-neutral-600">Memory Tile #{i + 1}</span>
                  </div>
                ))}
              </div>
              {content.caption && (
                <p className="text-xs text-neutral-700 font-serif leading-relaxed text-center">
                  {content.caption}
                </p>
              )}
            </div>
          )}

          {/* AUDIO PLAYER EXHIBIT */}
          {object.type === 'audio-player' && (
            <div className="p-6 bg-white rounded-xl border border-ivory-200 shadow-xs space-y-4 text-center">
              <div className="w-16 h-16 rounded-full bg-terracotta-100 text-terracotta-700 flex items-center justify-center mx-auto">
                <Volume2 className="w-8 h-8 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-serif font-bold text-neutral-900">
                  {content.trackTitle || 'Spatial Audio Exhibit'}
                </h3>
                <p className="text-xs text-neutral-500 mt-1">
                  {content.description || 'Proximity acoustic recording preserved for this room.'}
                </p>
              </div>
              <div className="p-3 bg-ivory-50 rounded-lg border border-ivory-200 flex items-center justify-center gap-2 text-xs font-medium text-neutral-700">
                <span>Soundscape Active • Step closer in 3D space to immerse in audio</span>
              </div>
            </div>
          )}

          {/* WELCOME BOARD EXHIBIT */}
          {object.type === 'welcome-board' && (
            <div className="p-6 bg-white rounded-xl border border-ivory-200 shadow-xs space-y-3 text-center font-serif">
              <span className="text-[10px] uppercase font-sans tracking-widest text-terracotta-700 font-semibold">
                Dedication Monument
              </span>
              <h3 className="text-2xl font-bold text-neutral-900">
                {content.welcomeTitle || 'Welcome to Memory Museum'}
              </h3>
              <p className="text-xs text-neutral-700 leading-relaxed max-w-md mx-auto">
                {content.welcomeMessage ||
                  'Step forward, wander between moments in time, and inspect photographs, plaques, and auditory memories preserved forever.'}
              </p>
              {content.creatorSignature && (
                <div className="text-xs italic text-neutral-500 pt-2">
                  Curated with care by {content.creatorSignature}
                </div>
              )}
            </div>
          )}

          {/* DECORATIVE OBJECT */}
          {object.type === 'decorative-object' && (
            <div className="p-5 bg-white rounded-xl border border-ivory-200 text-center space-y-2">
              <h3 className="font-serif font-bold text-base text-neutral-900">
                Architectural Pedestal & Stanchion
              </h3>
              <p className="text-xs text-neutral-600">
                Classic museum gallery element with{' '}
                <span className="font-medium text-neutral-800">{content.materialFinish || 'stone'}</span> finish.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-white/80 border-t border-ivory-200 flex items-center justify-between">
          <span className="text-[11px] text-neutral-500">
            Press <kbd className="px-1.5 py-0.5 bg-ivory-200 rounded text-[10px] font-mono text-neutral-700">ESC</kbd> or click Close to return to walkthrough
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-terracotta-600 hover:bg-terracotta-700 text-white transition-colors"
          >
            Close Exhibit
          </button>
        </div>
      </div>
    </div>
  );
}
