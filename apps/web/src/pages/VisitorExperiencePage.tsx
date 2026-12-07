import { useEffect, useState, useRef, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { useDesktopInput } from '../features/engine/input/useDesktopInput';
import {
  Volume2,
  VolumeX,
  Share2,
  Maximize2,
  Minimize2,
  Sparkles,
  Check,
  AlertCircle,
  HelpCircle,
  Eye,
  Mic,
  MicOff,
} from 'lucide-react';
import type { SceneData, SceneObject } from '@experience-platform/scene-schema';
import type { AvatarConfig } from '@experience-platform/shared-types';
import { EnvironmentLights } from '../features/engine/EnvironmentLights';
import { MemoryMuseumShell } from '../features/templates/MemoryMuseumShell';
import { SceneObjectRenderer } from '../features/objects/SceneObjectRenderer';
import { PlayerController } from '../features/engine/physics/PlayerController';
import { InteractionRaycaster } from '../features/engine/interaction/InteractionRaycaster';
import { useEngineStore } from '../stores/useEngineStore';
import { useAuthStore } from '../stores/useAuthStore';
import { ExhibitInspectionModal } from '../features/visitor/ExhibitInspectionModal';
import { VisitorJoinModal } from '../features/visitor/VisitorJoinModal';
import { queueInteract } from '../features/engine/input/inputState';
import { useMultiplayerClient } from '../features/multiplayer/useMultiplayerClient';
import { RemotePlayerAvatar } from '../features/multiplayer/RemotePlayerAvatar';
import { MultiplayerChatDrawer } from '../features/multiplayer/MultiplayerChatDrawer';
import { AvatarCustomizerModal } from '../features/avatars/AvatarCustomizerModal';
import { preloadVRM } from '../features/avatars/VRMAvatarRenderer';
import { useProximityVoice } from '../features/voice/useProximityVoice';
import { PerformanceMonitor } from '../features/viewport/PerformanceMonitor';
import { TouchControlsOverlay } from '../features/viewport/TouchControlsOverlay';
import { OrientationPromptOverlay } from '../features/viewport/OrientationPromptOverlay';
import { LightingRig } from '../features/templates/LightingRig';
import { MuseumMusicPlayer } from '../features/audio/MuseumMusicPlayer';

interface PublicExperienceData {
  experience: {
    id: string;
    title: string;
    description: string;
    status: string;
    maxVisitors: number;
    voiceEnabled: boolean;
    publishedAt: string;
  };
  currentVersion: {
    id: string;
    versionNumber: number;
    sceneData: SceneData;
    createdAt: string;
  };
  creator: {
    id: string;
    displayName: string;
    avatarConfig: any;
  };
}

export function VisitorExperiencePage() {
  const { experienceId } = useParams<{ experienceId: string }>();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PublicExperienceData | null>(null);

  // Sound & HUD state
  const [isAudioMuted, setIsAudioMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Exhibit inspection
  const [inspectedObject, setInspectedObject] = useState<SceneObject | null>(null);

  const focusedInteractable = useEngineStore((s) => s.focusedInteractable);
  const lastInteraction = useEngineStore((s) => s.lastInteraction);
  const clearLastInteraction = useEngineStore((s) => s.clearLastInteraction);
  const isPointerLocked = useEngineStore((s) => s.isPointerLocked);
  const isTouchDevice = useEngineStore((s) => s.isTouchDevice);
  const containerRef = useRef<HTMLDivElement>(null);

  // Hook desktop keyboard (WASD/arrows/space) and mouse listeners
  useDesktopInput(containerRef);

  const { session, profile, isInitialized: isAuthInitialized } = useAuthStore();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [visitorDisplayName, setVisitorDisplayName] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('visitor_name');
      if (stored) return stored;
    }
    return '';
  });

  const [isJoinModalOpen, setIsJoinModalOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const completed = sessionStorage.getItem('visitor_profile_completed');
      return completed !== 'true';
    }
    return true;
  });

  const [guestFallbackName] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('visitor_name');
      if (stored) return stored;
      const gen = `Visitor ${Math.floor(1000 + Math.random() * 9000)}`;
      sessionStorage.setItem('visitor_name', gen);
      return gen;
    }
    return `Visitor ${Math.floor(1000 + Math.random() * 9000)}`;
  });

  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [localAvatarConfig, setLocalAvatarConfig] = useState<AvatarConfig | undefined>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem('visitor_avatar_config');
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return undefined;
  });

  const effectiveDisplayName =
    visitorDisplayName ||
    profile?.displayName ||
    session?.user?.user_metadata?.display_name ||
    guestFallbackName;

  const effectiveAvatarConfig =
    localAvatarConfig ||
    profile?.avatarConfig ||
    session?.user?.user_metadata?.avatar_config;

  // Proactively preload VRM avatar models so persona switching is instantaneous
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = setTimeout(() => {
      preloadVRM('/avatars/male_avatar.vrm').catch(() => {});
      preloadVRM('/avatars/female_avatar.vrm').catch(() => {});
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const [mutedSessionIds, setMutedSessionIds] = useState<Set<string>>(new Set());
  const handleToggleMutePlayer = (sessionId: string) => {
    setMutedSessionIds((prev) => {
      const next = new Set(prev);
      if (next.has(sessionId)) next.delete(sessionId);
      else next.add(sessionId);
      return next;
    });
  };

  // Authoritative multiplayer synchronization client
  const {
    connectionStatus,
    activePlayers,
    chatMessages,
    sendMovement,
    sendChat,
    sendInteraction,
    sendAvatarUpdate,
    sendVoiceState,
  } = useMultiplayerClient({
    experienceId,
    authToken: session?.access_token,
    guestName: effectiveDisplayName,
    avatarConfig: effectiveAvatarConfig,
    spawnPosition: data?.currentVersion.sceneData.spawn.position,
    spawnRotation: data?.currentVersion.sceneData.spawn.rotation,
    enabled: Boolean(experienceId && data && isAuthInitialized && !isJoinModalOpen),
  });

  // Opt-in proximity voice chat with local VAD speaking detection
  const {
    isVoiceActive,
    isMuted: isVoiceMuted,
    isSpeaking: isLocalSpeaking,
    toggleVoice,
    toggleMute: toggleVoiceMute,
  } = useProximityVoice({
    experienceId,
    authToken: session?.access_token,
    guestName: effectiveDisplayName,
    onVoiceStateChange: (isSpeaking) => {
      sendVoiceState(isSpeaking);
    },
    mutedSessionIds,
  });

  const handleVisitorJoin = (joinedData: {
    displayName: string;
    gender: 'male' | 'female';
    avatarConfig: AvatarConfig;
  }) => {
    setVisitorDisplayName(joinedData.displayName);
    setLocalAvatarConfig(joinedData.avatarConfig);
    setIsJoinModalOpen(false);
  };

  const handleSaveAvatar = (newConfig: AvatarConfig) => {
    setLocalAvatarConfig(newConfig);
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('visitor_avatar_config', JSON.stringify(newConfig));
      } catch {}
    }
    sendAvatarUpdate(newConfig);
  };

  // Initialize guest session ID in sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && !sessionStorage.getItem('visitor_session_id')) {
      const guestId = `guest_${Math.random().toString(36).substring(2, 10)}`;
      sessionStorage.setItem('visitor_session_id', guestId);
    }
  }, []);

  // Fetch published experience
  useEffect(() => {
    if (!experienceId) return;

    const fetchPublicExperience = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/v1/experiences/${experienceId}/public`);
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          throw new Error(json?.error?.message || `Experience could not be loaded (${res.status})`);
        }
        setData(json.data);
      } catch (err: any) {
        setError(err.message || 'Error loading public experience');
      } finally {
        setLoading(false);
      }
    };

    fetchPublicExperience();
  }, [experienceId]);

  // Synchronize raycast interaction trigger with inspection modal
  useEffect(() => {
    if (lastInteraction && data?.currentVersion.sceneData.objects) {
      const obj = data.currentVersion.sceneData.objects.find(
        (o) => o.id === lastInteraction.id
      );
      if (obj) {
        setInspectedObject(obj);
      }
      clearLastInteraction();
    }
  }, [lastInteraction, data, clearLastInteraction]);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleCopyShareLink = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Loading Screen
  if (loading) {
    return (
      <div className="min-h-screen bg-ivory-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-terracotta-100 text-terracotta-700 flex items-center justify-center shadow-md animate-pulse mb-4">
          <Sparkles className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-neutral-900 tracking-tight">
          Opening Exhibition Doors...
        </h1>
        <p className="text-xs text-neutral-500 mt-2 font-serif italic">
          Preparing 3D memory sanctuary and spatial gallery
        </p>
      </div>
    );
  }

  // Error / Draft State
  if (error || !data) {
    return (
      <div className="min-h-screen bg-ivory-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-neutral-900">
          Exhibition Currently Unavailable
        </h1>
        <p className="text-sm text-neutral-600 max-w-md mt-2 leading-relaxed">
          {error || 'This experience has not yet been published or is undergoing curation.'}
        </p>
        <div className="flex items-center gap-3 mt-6">
          <Link
            to="/dashboard"
            className="px-4 py-2 bg-ivory-100 hover:bg-ivory-200 text-neutral-800 rounded-xl text-xs font-semibold border border-ivory-300 transition-colors"
          >
            Go to Platform
          </Link>
          <Link
            to="/join"
            className="px-4 py-2 bg-terracotta-600 hover:bg-terracotta-700 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            Enter with Invitation Code
          </Link>
        </div>
      </div>
    );
  }

  const { experience, currentVersion, creator } = data;
  const sceneData = currentVersion.sceneData;

  const handleContainerClick = () => {
    if (isJoinModalOpen || isAvatarModalOpen || inspectedObject || showHelp) return;
    const isTouch = isTouchDevice || (typeof window !== 'undefined' && window.innerWidth <= 768);
    if (isTouch) return;
    const canvas = containerRef.current?.querySelector('canvas');
    if (canvas && typeof canvas.requestPointerLock === 'function' && !document.pointerLockElement) {
      canvas.requestPointerLock();
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      className="relative w-screen h-screen overflow-hidden bg-ivory-100 select-none"
    >
      {/* 3D WebGL Canvas */}
      <Canvas
        shadows
        camera={{ position: [0, 1.6, 5], fov: 65 }}
        className="w-full h-full"
      >
        <Suspense fallback={null}>
          {/* Dynamic Resolution Scaling & GPU Performance Monitor */}
          <PerformanceMonitor lowFpsThreshold={28} minDpr={0.85} enableDRS={true} />

          <Physics gravity={[0, -18, 0]} timeStep={1 / 60}>
            {/* Lighting based on published scene */}
            <EnvironmentLights environment={sceneData.environment} />
            <LightingRig />

            {/* Architectural shell */}
            <MemoryMuseumShell />

            {/* First-person / third-person player controller */}
            <PlayerController
              spawnPosition={sceneData.spawn.position}
              spawnRotation={sceneData.spawn.rotation}
              avatarConfig={effectiveAvatarConfig}
              isCurator={Boolean(session?.user?.id && creator.id === session.user.id)}
              onMovementChange={sendMovement}
            />
            <InteractionRaycaster />

            {/* Remote Multiplayer Visitors */}
            {Array.from(activePlayers.values()).map((remotePlayer) => (
              <RemotePlayerAvatar
                key={remotePlayer.sessionId}
                player={remotePlayer}
                isCurator={creator.id === remotePlayer.userId}
              />
            ))}

            {/* Scene exhibits */}
            {sceneData.objects.map((obj) => (
              <SceneObjectRenderer
                key={obj.id}
                object={obj}
                experienceId={experience.id}
                onInspect={(clickedObj) => {
                  setInspectedObject(clickedObj);
                  sendInteraction(clickedObj.id, 'inspect');
                }}
              />
            ))}
          </Physics>
        </Suspense>
      </Canvas>

      {/* Ambient Museum Music Player (MP3 or YouTube) */}
      <MuseumMusicPlayer environment={sceneData.environment} isMuted={isAudioMuted} />

      {/* Visitor Header HUD */}
      <header className="absolute top-0 inset-x-0 p-4 pointer-events-none flex items-center justify-between z-20">
        {/* Title and Curator Badge */}
        <div className="pointer-events-auto bg-white/90 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-ivory-200 shadow-lg flex items-center gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-sm font-bold text-neutral-900 tracking-tight">
                {experience.title}
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.2 bg-terracotta-50 text-terracotta-700 rounded-full border border-terracotta-200">
                v{currentVersion.versionNumber}
              </span>
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-semibold border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>{activePlayers.size + 1} Exploring Gallery</span>
              </div>
            </div>
            <div className="text-[11px] text-neutral-500 flex items-center gap-1.5">
              <span>Curated by</span>
              <span className="font-semibold text-neutral-800">{creator.displayName}</span>
            </div>
          </div>
        </div>

        {/* Action Controls (Desktop only - mobile touch uses Quick Action Bar) */}
        {!isTouchDevice && (
          <div className="pointer-events-auto flex items-center gap-2 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl border border-ivory-200 shadow-lg">
          {/* Share Button */}
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="p-2 rounded-xl text-neutral-600 hover:text-neutral-900 hover:bg-ivory-100 transition-colors flex items-center gap-1 text-xs font-medium"
            title="Copy shareable link"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700 hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>

          {/* Avatar Customizer Button */}
          <button
            type="button"
            onClick={() => setIsAvatarModalOpen(true)}
            className="p-2 rounded-xl text-neutral-600 hover:text-neutral-900 hover:bg-ivory-100 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Customize 3D Persona & Avatar"
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="hidden md:inline">Avatar</span>
          </button>

          {/* Proximity Voice Toggle Button */}
          <button
            type="button"
            onClick={isVoiceActive ? toggleVoiceMute : toggleVoice}
            className={`p-2 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
              isVoiceActive
                ? isVoiceMuted
                  ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200'
                  : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'
                : 'text-neutral-600 hover:text-neutral-900 hover:bg-ivory-100'
            }`}
            title={
              isVoiceActive
                ? isVoiceMuted
                  ? 'Microphone muted (Click to unmute)'
                  : 'Microphone live (Click to mute)'
                : 'Join proximity voice chat'
            }
          >
            {isVoiceActive ? (
              isVoiceMuted ? (
                <>
                  <MicOff className="w-4 h-4 text-amber-600" />
                  <span className="hidden md:inline text-amber-700">Muted</span>
                </>
              ) : (
                <>
                  <Mic className={`w-4 h-4 text-emerald-600 ${isLocalSpeaking ? 'animate-bounce' : ''}`} />
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="hidden md:inline text-emerald-700">Voice On</span>
                </>
              )
            ) : (
              <>
                <MicOff className="w-4 h-4 text-neutral-400" />
                <span className="hidden md:inline">Voice</span>
              </>
            )}
          </button>

          {/* Audio Soundscape Toggle */}
          <button
            type="button"
            onClick={() => setIsAudioMuted(!isAudioMuted)}
            className="p-2 rounded-xl text-neutral-600 hover:text-neutral-900 hover:bg-ivory-100 transition-colors"
            title={isAudioMuted ? 'Unmute Ambient Soundscape' : 'Mute Ambient Soundscape'}
          >
            {isAudioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-terracotta-600" />}
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="p-2 rounded-xl text-neutral-600 hover:text-neutral-900 hover:bg-ivory-100 transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Help Button */}
          <button
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className="p-2 rounded-xl text-neutral-600 hover:text-neutral-900 hover:bg-ivory-100 transition-colors"
            title="Controls & Navigation Guide"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      )}
      </header>

      {/* Reticle & Proximity Tooltip */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
        <div className="relative flex flex-col items-center">
          {/* Subtle crosshair dot */}
          <div
            className={`w-2 h-2 rounded-full border transition-all duration-150 ${
              focusedInteractable
                ? 'bg-terracotta-600 border-white scale-150 shadow-md'
                : 'bg-neutral-800/40 border-white/60'
            }`}
          />
          {focusedInteractable && (
            <button
              type="button"
              onClick={() => queueInteract()}
              className="pointer-events-auto mt-4 px-4 py-1.5 rounded-full bg-neutral-900/90 text-white text-xs font-medium shadow-xl border border-white/20 hover:bg-neutral-800 transition-all flex items-center gap-1.5 animate-bounce-subtle"
            >
              <Eye className="w-3.5 h-3.5 text-terracotta-400" />
              <span>Press [E] to Inspect {focusedInteractable.label}</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Hint Banner (Desktop only) */}
      {!isPointerLocked && !isTouchDevice && (
        <div className="hidden md:flex absolute bottom-5 inset-x-0 pointer-events-none justify-center z-20">
          <div className="pointer-events-auto px-4 py-2 rounded-full bg-neutral-900/85 backdrop-blur-md text-white text-xs shadow-lg flex items-center gap-3">
            <span>Click to enter museum walkthrough</span>
            <div className="h-3 w-px bg-white/30" />
            <div className="flex items-center gap-2 text-neutral-300 font-mono text-[11px]">
              <span>WASD Walk</span>
              <span>•</span>
              <span>Mouse Look</span>
              <span>•</span>
              <span>[E] Inspect</span>
              <span>•</span>
              <span>ESC Release</span>
            </div>
          </div>
        </div>
      )}

      {/* Controls Help Modal */}
      {showHelp &&
        (typeof document !== 'undefined'
          ? createPortal(
              <div
                className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60"
                role="presentation"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setShowHelp(false);
                }}
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  className="relative z-10 bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4 border border-ivory-200"
                >
                  <h3 className="font-serif font-bold text-base text-neutral-900">
                    Visitor Navigation Guide
                  </h3>
                  <div className="space-y-2 text-xs text-neutral-600">
                    <div className="flex justify-between py-1 border-b border-ivory-100">
                      <span className="font-semibold">Move Forward / Back</span>
                      <kbd className="px-2 py-0.5 bg-ivory-100 rounded font-mono">W / S</kbd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-ivory-100">
                      <span className="font-semibold">Strafe Left / Right</span>
                      <kbd className="px-2 py-0.5 bg-ivory-100 rounded font-mono">A / D</kbd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-ivory-100">
                      <span className="font-semibold">Look Around</span>
                      <kbd className="px-2 py-0.5 bg-ivory-100 rounded font-mono">Mouse</kbd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-ivory-100">
                      <span className="font-semibold">Inspect Exhibit</span>
                      <kbd className="px-2 py-0.5 bg-ivory-100 rounded font-mono">E or Click</kbd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-ivory-100">
                      <span className="font-semibold">Release Cursor</span>
                      <kbd className="px-2 py-0.5 bg-ivory-100 rounded font-mono">ESC</kbd>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHelp(false)}
                    className="w-full py-2 bg-terracotta-600 hover:bg-terracotta-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Got it
                  </button>
                </div>
              </div>,
              document.body
            )
          : null)}

      {/* Exhibit Inspection Modal */}
      <ExhibitInspectionModal
        object={inspectedObject}
        onClose={() => setInspectedObject(null)}
      />

      {/* Real-time Multiplayer Chat & Visitor Roster Overlay */}
      <MultiplayerChatDrawer
        connectionStatus={connectionStatus}
        activePlayers={activePlayers}
        chatMessages={chatMessages}
        onSendMessage={sendChat}
        curatorDisplayName={creator.displayName}
        isOpen={isChatOpen}
        onToggle={() => setIsChatOpen(!isChatOpen)}
        mutedSessionIds={mutedSessionIds}
        onToggleMutePlayer={handleToggleMutePlayer}
      />

      {/* Visitor Onboarding Welcome Modal (Asks for Name & Gender, equips VRM Male/Female) */}
      <VisitorJoinModal
        isOpen={isJoinModalOpen}
        experienceTitle={experience?.title}
        initialName={effectiveDisplayName}
        onJoin={handleVisitorJoin}
      />

      {/* In-Experience 3D Avatar Customizer Modal */}
      <AvatarCustomizerModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        currentConfig={effectiveAvatarConfig}
        onSave={handleSaveAvatar}
        isCurator={Boolean(session?.user?.id && creator.id === session.user.id)}
      />

      {/* Mobile Touch Ergonomics Overlay (Dual-zone joystick, touch look, contextual FAB) */}
      <TouchControlsOverlay
        onInteract={() => {
          if (focusedInteractable) {
            queueInteract();
          }
        }}
        isChatOpen={isChatOpen}
        onToggleChat={() => setIsChatOpen(!isChatOpen)}
        isVoiceActive={isVoiceActive}
        isVoiceMuted={isVoiceMuted}
        isSpeaking={isLocalSpeaking}
        onToggleVoice={isVoiceActive ? toggleVoiceMute : toggleVoice}
        onOpenAvatarModal={() => setIsAvatarModalOpen(true)}
      />

      {/* Landscape Console Orientation Prompt (Encourages Free Fire / BGMI horizontal mode) */}
      <OrientationPromptOverlay />
    </div>
  );
}
