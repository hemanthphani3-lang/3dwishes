import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Image as ImageIcon,
  BookOpen,
  Volume2,
  Sparkles,
  Info,
  Calendar,
  Play,
  Pause,
  Disc,
  Film,
} from 'lucide-react';
import type { SceneObject } from '@experience-platform/scene-schema';

interface ExhibitInspectionModalProps {
  object: SceneObject | null;
  onClose: () => void;
}

export function ExhibitInspectionModal({ object, onClose }: ExhibitInspectionModalProps) {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  if (!object) return null;

  const content = object.content as Record<string, any>;
  const expMatch =
    (typeof window !== 'undefined'
      ? window.location.pathname.match(/\/(?:e|studio|preview)\/([a-f0-9\-]+)/i)?.[1]
      : undefined) ||
    content.assetUrl?.match(/experience-assets\/[^/]+\/([a-f0-9\-]+)\//i)?.[1] ||
    content.assetUrl?.match(/\/experiences\/([a-f0-9\-]+)\//i)?.[1] ||
    content.imageUrl?.match(/experience-assets\/[^/]+\/([a-f0-9\-]+)\//i)?.[1] ||
    content.imageUrl?.match(/\/experiences\/([a-f0-9\-]+)\//i)?.[1];

  let mediaUrl = content.assetUrl || content.imageUrl;
  if (
    (mediaUrl?.includes('supabase.co/storage') || !mediaUrl) &&
    content.assetId &&
    content.assetId !== 'placeholder-photo' &&
    expMatch
  ) {
    mediaUrl = `/api/v1/experiences/${expMatch}/assets/${content.assetId}/raw`;
  }

  let audioUrl = content.audioUrl;
  if (
    (audioUrl?.includes('supabase.co/storage') || !audioUrl) &&
    content.audioAssetId &&
    expMatch
  ) {
    audioUrl = `/api/v1/experiences/${expMatch}/assets/${content.audioAssetId}/raw`;
  }

  const isVideo =
    content.mediaType === 'video' ||
    (typeof mediaUrl === 'string' &&
      (mediaUrl.includes('data:video') ||
        mediaUrl.endsWith('.mp4') ||
        mediaUrl.endsWith('.webm') ||
        mediaUrl.endsWith('.mov')));

  const toggleAudio = () => {
    if (!audioRef.current && audioUrl) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onended = () => setIsPlayingAudio(false);
    }

    if (audioRef.current) {
      if (isPlayingAudio) {
        audioRef.current.pause();
        setIsPlayingAudio(false);
      } else {
        audioRef.current.play().catch(() => {});
        setIsPlayingAudio(true);
      }
    } else {
      // Fallback synthesizer chime if no audioUrl
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
      setIsPlayingAudio(true);
      setTimeout(() => setIsPlayingAudio(false), 1200);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] overflow-y-auto flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-ivory-50 text-neutral-900 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-ivory-300 flex flex-col my-auto max-h-[90vh]">
        {/* Header */}
        <div className="shrink-0 px-6 py-4 bg-white/80 border-b border-ivory-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-terracotta-100 text-terracotta-700 flex items-center justify-center">
              {object.type === 'photo-frame' && (isVideo ? <Film className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />)}
              {object.type === 'text-plaque' && <BookOpen className="w-4 h-4" />}
              {object.type === 'memory-wall' && <ImageIcon className="w-4 h-4" />}
              {object.type === 'audio-player' && <Volume2 className="w-4 h-4" />}
              {object.type === 'welcome-board' && <Info className="w-4 h-4" />}
              {object.type === 'decorative-object' && <Sparkles className="w-4 h-4" />}
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-widest font-semibold text-terracotta-700">
                {object.type === 'audio-player' ? 'Antique Music Recorder' : 'Museum Exhibit Inspection'}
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
              <div className="relative aspect-4/3 rounded-xl bg-neutral-900 border-4 border-ivory-200 shadow-inner overflow-hidden flex items-center justify-center">
                {mediaUrl ? (
                  isVideo ? (
                    <video
                      src={mediaUrl}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full object-contain bg-black"
                    />
                  ) : (
                    <img
                      src={mediaUrl}
                      alt={content.caption || 'Archival photograph'}
                      className="w-full h-full object-contain"
                    />
                  )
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
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-amber-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    Museum Description Stand Placard
                  </div>
                  <p className="text-xs text-neutral-700 leading-relaxed font-serif bg-amber-50/50 p-3.5 rounded-xl border border-amber-200/80 shadow-2xs">
                    {content.description}
                  </p>
                </div>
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

          {/* AUDIO PLAYER EXHIBIT (ANTIQUE MUSIC RECORDER) */}
          {object.type === 'audio-player' && (
            <div className="p-6 bg-linear-to-b from-amber-50/80 to-white rounded-xl border border-amber-200/70 shadow-sm space-y-4 text-center">
              <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                <div
                  className={`w-20 h-20 rounded-full bg-amber-900/10 border-2 border-amber-800/40 flex items-center justify-center transition-transform ${
                    isPlayingAudio ? 'animate-spin' : ''
                  }`}
                  style={{ animationDuration: '3s' }}
                >
                  <Disc className="w-10 h-10 text-amber-900 stroke-[1.5]" />
                </div>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-amber-800">
                  Antique Gramophone & Voice Recorder
                </span>
                <h3 className="text-base font-serif font-bold text-neutral-900 mt-1">
                  {content.trackTitle || 'Voice Note / Acoustic Memory'}
                </h3>
                <p className="text-xs text-neutral-600 mt-1">
                  {content.description || 'Acoustic voice note preserved on lacquer recording disc.'}
                </p>
              </div>

              <div className="pt-2 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAudio}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-amber-800 hover:bg-amber-900 text-white shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
                >
                  {isPlayingAudio ? (
                    <>
                      <Pause className="w-4 h-4 fill-white" /> Pause Recording
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-white" /> Play Voice Note
                    </>
                  )}
                </button>
                <span className="text-[10px] text-neutral-500">
                  {content.audioUrl ? 'Custom voice/audio recording loaded' : 'Sample music box chime mode'}
                </span>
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
        <div className="shrink-0 px-6 py-3 bg-white/80 border-t border-ivory-200 flex items-center justify-between">
          <span className="text-[11px] text-neutral-500">
            Press <kbd className="px-1.5 py-0.5 bg-ivory-200 rounded text-[10px] font-mono text-neutral-700">ESC</kbd> or click Close to return to walkthrough
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-terracotta-600 hover:bg-terracotta-700 text-white transition-colors cursor-pointer"
          >
            Close Exhibit
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}
