import { useEffect, useRef } from 'react';
import type { EnvironmentConfig } from '@experience-platform/scene-schema';

export interface MuseumMusicPlayerProps {
  environment?: EnvironmentConfig;
  isMuted?: boolean;
}

/**
 * Extracts the 11-character YouTube video ID from common YouTube URL formats
 * (watch?v=, youtu.be/, embed/, shorts/, live/).
 */
export function extractYouTubeVideoId(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

/**
 * MuseumMusicPlayer
 * Plays ambient museum background music from either an uploaded MP3 (data URL / URL)
 * or a YouTube link, respecting volume and mute state.
 */
export function MuseumMusicPlayer({ environment, isMuted = false }: MuseumMusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const musicEnabled = Boolean(environment?.musicEnabled);
  const volume = environment?.ambientVolume ?? 0.5;
  const sourceType = environment?.musicSourceType;
  const musicUrl = environment?.musicUrl;
  const musicDataUrl = environment?.musicDataUrl;

  const youtubeId =
    sourceType === 'youtube' || (!musicDataUrl && extractYouTubeVideoId(musicUrl))
      ? extractYouTubeVideoId(musicUrl)
      : null;

  const mp3Src = !youtubeId ? musicDataUrl || musicUrl : undefined;

  // Handle MP3 audio playback, volume, mute, and browser autoplay fallback
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !musicEnabled || !mp3Src) {
      if (audio) {
        audio.pause();
      }
      return;
    }

    audio.volume = Math.max(0, Math.min(1, volume));
    audio.muted = isMuted;

    const tryPlay = () => {
      if (audio.paused && musicEnabled && !isMuted) {
        audio.play().catch(() => {
          // Autoplay blocked by browser until user interacts
        });
      }
    };

    tryPlay();

    const handleInteraction = () => {
      tryPlay();
    };

    window.addEventListener('pointerdown', handleInteraction, { once: true });
    window.addEventListener('keydown', handleInteraction, { once: true });

    return () => {
      window.removeEventListener('pointerdown', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
  }, [musicEnabled, mp3Src, volume, isMuted]);

  // Sync YouTube IFrame volume & mute state via postMessage
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || !iframe.contentWindow || !musicEnabled || !youtubeId) return;

    const sendCommand = (func: string, args: unknown[] = []) => {
      iframe.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    };

    sendCommand('setVolume', [Math.round(Math.max(0, Math.min(1, volume)) * 100)]);
    if (isMuted) {
      sendCommand('mute');
    } else {
      sendCommand('unMute');
      sendCommand('playVideo');
    }
  }, [musicEnabled, youtubeId, volume, isMuted]);

  if (!musicEnabled) return null;

  if (youtubeId) {
    const embedUrl = `https://www.youtube.com/embed/${youtubeId}?autoplay=1&loop=1&playlist=${youtubeId}&enablejsapi=1&controls=0&disablekb=1&fs=0`;
    return (
      <iframe
        ref={iframeRef}
        src={embedUrl}
        title="Museum Ambient Music"
        allow="autoplay; encrypted-media"
        className="fixed -left-[9999px] -top-[9999px] w-1 h-1 opacity-0 pointer-events-none"
        aria-hidden="true"
      />
    );
  }

  if (mp3Src) {
    return (
      <audio
        ref={audioRef}
        src={mp3Src}
        loop
        autoPlay
        preload="auto"
        className="hidden"
        aria-hidden="true"
      />
    );
  }

  return null;
}
