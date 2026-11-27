import { useState, useRef, useEffect, useCallback } from 'react';

export interface UseProximityVoiceOptions {
  experienceId?: string;
  authToken?: string;
  guestName?: string;
  onVoiceStateChange?: (isSpeaking: boolean) => void;
  mutedSessionIds?: Set<string>;
}

export interface UseProximityVoiceReturn {
  isVoiceActive: boolean;
  isMuted: boolean;
  isSpeaking: boolean;
  permissionState: 'prompt' | 'granted' | 'denied' | 'unsupported';
  errorMessage: string | null;
  toggleVoice: () => Promise<void>;
  toggleMute: () => void;
  startVoice: () => Promise<void>;
  stopVoice: () => void;
}

export function useProximityVoice({
  experienceId,
  authToken,
  guestName,
  onVoiceStateChange,
}: UseProximityVoiceOptions): UseProximityVoiceReturn {
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'unsupported'>('prompt');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const vadRafRef = useRef<number | null>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isSpeakingRef = useRef(false);

  // Stop media stream and audio processing
  const stopVoice = useCallback(() => {
    if (vadRafRef.current) {
      cancelAnimationFrame(vadRafRef.current);
      vadRafRef.current = null;
    }
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    setIsVoiceActive(false);
    setIsSpeaking(false);
    isSpeakingRef.current = false;
    onVoiceStateChange?.(false);
  }, [onVoiceStateChange]);

  // Start voice: request mic access, initialize VAD analyzer, fetch voice token
  const startVoice = useCallback(async () => {
    setErrorMessage(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setPermissionState('unsupported');
      setErrorMessage('Microphone access is not supported by your browser environment.');
      return;
    }

    try {
      // Fetch voice room token from API
      if (experienceId) {
        const query = guestName ? `?guestName=${encodeURIComponent(guestName)}` : '';
        const headers: Record<string, string> = {};
        if (authToken) {
          headers['Authorization'] = `Bearer ${authToken}`;
        }
        await fetch(`/api/v1/experiences/${experienceId}/voice/token${query}`, { headers })
          .catch((err) => console.warn('Could not retrieve voice token:', err));
      }

      // Request microphone media stream
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      mediaStreamRef.current = stream;
      setPermissionState('granted');
      setIsVoiceActive(true);
      setIsMuted(false);

      // Initialize Web Audio API for Voice Activity Detection (VAD)
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.4;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      // Local VAD detection loop
      const checkAudioLevel = () => {
        if (!analyserRef.current || !mediaStreamRef.current) return;

        analyserRef.current.getByteTimeDomainData(dataArray);

        // Calculate Root-Mean-Square (RMS) amplitude
        let sumSquares = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const sample = dataArray[i] ?? 128;
          const norm = (sample - 128) / 128;
          sumSquares += norm * norm;
        }
        const rms = Math.sqrt(sumSquares / dataArray.length);

        // Speech threshold: > 0.04 indicates active speech
        const speechThreshold = 0.04;
        const nowSpeaking = rms > speechThreshold;

        if (nowSpeaking) {
          if (silenceTimeoutRef.current) {
            clearTimeout(silenceTimeoutRef.current);
            silenceTimeoutRef.current = null;
          }
          if (!isSpeakingRef.current) {
            isSpeakingRef.current = true;
            setIsSpeaking(true);
            onVoiceStateChange?.(true);
          }
        } else if (isSpeakingRef.current && !silenceTimeoutRef.current) {
          // Debounce silence by 350ms to prevent flickering between syllables
          silenceTimeoutRef.current = setTimeout(() => {
            isSpeakingRef.current = false;
            setIsSpeaking(false);
            onVoiceStateChange?.(false);
            silenceTimeoutRef.current = null;
          }, 350);
        }

        vadRafRef.current = requestAnimationFrame(checkAudioLevel);
      };

      vadRafRef.current = requestAnimationFrame(checkAudioLevel);
    } catch (err: any) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionState('denied');
        setErrorMessage('Microphone permission was denied. Please allow microphone access in your browser settings.');
      } else {
        setErrorMessage(err.message || 'Unable to access microphone.');
      }
      stopVoice();
    }
  }, [experienceId, authToken, guestName, onVoiceStateChange, stopVoice]);

  // Toggle voice on / off
  const toggleVoice = useCallback(async () => {
    if (isVoiceActive) {
      stopVoice();
    } else {
      await startVoice();
    }
  }, [isVoiceActive, startVoice, stopVoice]);

  // Toggle mute / unmute
  const toggleMute = useCallback(() => {
    if (!mediaStreamRef.current) return;

    const nextMuted = !isMuted;
    mediaStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });

    setIsMuted(nextMuted);
    if (nextMuted) {
      if (isSpeakingRef.current) {
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        onVoiceStateChange?.(false);
      }
    }
  }, [isMuted, onVoiceStateChange]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      stopVoice();
    };
  }, [stopVoice]);

  return {
    isVoiceActive,
    isMuted,
    isSpeaking,
    permissionState,
    errorMessage,
    toggleVoice,
    toggleMute,
    startVoice,
    stopVoice,
  };
}
