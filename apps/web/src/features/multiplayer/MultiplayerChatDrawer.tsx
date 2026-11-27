import { useState, useRef, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  Users,
  Send,
  X,
  Wifi,
  WifiOff,
  Volume2,
  VolumeX,
  AlertCircle,
} from 'lucide-react';
import type { ChatMessageBroadcastDTO, PlayerStateDTO } from '@experience-platform/multiplayer-protocol';
import type { MultiplayerConnectionStatus } from './useMultiplayerClient';
import { useEngineStore } from '../../stores/useEngineStore';

export interface MultiplayerChatDrawerProps {
  connectionStatus: MultiplayerConnectionStatus;
  activePlayers: Map<string, PlayerStateDTO>;
  chatMessages: ChatMessageBroadcastDTO[];
  onSendMessage: (content: string) => void;
  curatorDisplayName?: string;
  isOpen: boolean;
  onToggle: () => void;
  mutedSessionIds?: Set<string>;
  onToggleMutePlayer?: (sessionId: string) => void;
}

export function MultiplayerChatDrawer({
  connectionStatus,
  activePlayers,
  chatMessages,
  onSendMessage,
  curatorDisplayName,
  isOpen,
  onToggle,
  mutedSessionIds: externalMutedIds,
  onToggleMutePlayer,
}: MultiplayerChatDrawerProps) {
  const [activeTab, setActiveTab] = useState<'chat' | 'visitors'>('chat');
  const [inputText, setInputText] = useState('');
  const [internalMutedIds, setInternalMutedIds] = useState<Set<string>>(new Set());
  const [rateLimitWarning, setRateLimitWarning] = useState<string | null>(null);
  const isTouchDevice = useEngineStore((s) => s.isTouchDevice);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const sentTimestampsRef = useRef<number[]>([]);
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null);

  const activeMutedIds = externalMutedIds ?? internalMutedIds;

  const handleToggleMute = useCallback(
    (sessionId: string) => {
      if (onToggleMutePlayer) {
        onToggleMutePlayer(sessionId);
      } else {
        setInternalMutedIds((prev) => {
          const next = new Set(prev);
          if (next.has(sessionId)) {
            next.delete(sessionId);
          } else {
            next.add(sessionId);
          }
          return next;
        });
      }
    },
    [onToggleMutePlayer]
  );

  // Auto-scroll chat to bottom on new message
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  // Clean up warning timer on unmount
  useEffect(() => {
    return () => {
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    };
  }, []);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const content = inputText.trim();
    if (!content) return;

    const now = Date.now();
    // Filter to timestamps in last 5000ms
    const recent = sentTimestampsRef.current.filter((t) => now - t < 5000);

    // Rate-limiting check: maximum 3 messages per 5 seconds
    if (recent.length >= 3) {
      setRateLimitWarning('Rate limit: Please wait a few seconds before sharing another reflection.');
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
      warningTimerRef.current = setTimeout(() => {
        setRateLimitWarning(null);
      }, 4000);
      return;
    }

    sentTimestampsRef.current = [...recent, now];
    setRateLimitWarning(null);
    onSendMessage(content);
    setInputText('');
  };

  const visitorCount = activePlayers.size + 1; // including self

  // Filter messages to hide muted visitors
  const visibleMessages = chatMessages.filter(
    (msg) => !activeMutedIds.has(msg.senderId) && !activeMutedIds.has(msg.senderDisplayName)
  );
  const hiddenCount = chatMessages.length - visibleMessages.length;

  return (
    <>
      {/* Floating Toggle Pill Button when closed (Desktop only) */}
      {!isOpen && !isTouchDevice && (
        <button
          type="button"
          onClick={onToggle}
          className="hidden md:flex fixed bottom-6 right-6 z-30 px-3.5 py-2.5 bg-neutral-900/90 hover:bg-neutral-900 text-white rounded-full shadow-xl border border-white/15 items-center gap-2.5 text-xs font-semibold backdrop-blur-md transition-all cursor-pointer hover:scale-105"
        >
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                connectionStatus === 'connected'
                  ? 'bg-emerald-400 animate-pulse'
                  : connectionStatus === 'connecting'
                    ? 'bg-amber-400 animate-ping'
                    : 'bg-neutral-500'
              }`}
            />
            <span className="text-neutral-300">
              {visitorCount} {visitorCount === 1 ? 'Visitor' : 'Visitors'}
            </span>
          </div>
          <div className="w-px h-3.5 bg-white/20" />
          <MessageSquare className="w-3.5 h-3.5 text-amber-300" />
          <span className="hidden sm:inline">Gallery Chat</span>
        </button>
      )}

      {/* Slide-in Overlay Drawer when open */}
      {isOpen && (
        <div className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 left-4 sm:left-auto sm:w-96 max-h-[75vh] h-[460px] bg-white/95 backdrop-blur-xl border border-ivory-300 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200 z-40">
          {/* Header */}
          <div className="p-3.5 bg-ivory-100/90 border-b border-ivory-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'chat'
                    ? 'bg-neutral-900 text-white shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Chat</span>
                {visibleMessages.length > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-400 text-neutral-900 font-bold">
                    {visibleMessages.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('visitors')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'visitors'
                    ? 'bg-neutral-900 text-white shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Visitors ({visitorCount})</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span
                title={connectionStatus}
                className="flex items-center text-[10px] font-medium text-neutral-500"
              >
                {connectionStatus === 'connected' ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-neutral-400" />
                )}
              </span>
              <button
                type="button"
                onClick={onToggle}
                className="p-1 text-neutral-400 hover:text-neutral-700 rounded-md transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'chat' ? (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Rate limit warning banner */}
              {rateLimitWarning && (
                <div className="px-3 py-1.5 bg-amber-50 border-b border-amber-200 text-amber-800 text-[11px] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                  <span>{rateLimitWarning}</span>
                </div>
              )}

              {/* Message History */}
              <div
                ref={chatScrollRef}
                className="flex-1 p-3.5 overflow-y-auto space-y-2.5 text-xs select-text"
              >
                {visibleMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-4 text-neutral-400">
                    <MessageSquare className="w-8 h-8 text-neutral-300 mb-2" />
                    <p className="font-serif italic">Gallery chat is open.</p>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      Share memories and reflections with fellow visitors.
                    </p>
                  </div>
                ) : (
                  visibleMessages.map((msg) => (
                    <div key={msg.id} className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-neutral-800 text-[11px]">
                          {msg.senderDisplayName}
                        </span>
                        {curatorDisplayName && msg.senderDisplayName === curatorDisplayName && (
                          <span className="text-[9px] px-1 py-0.2 rounded bg-terracotta-100 text-terracotta-700 font-bold uppercase tracking-wider">
                            Curator
                          </span>
                        )}
                        <span className="text-[10px] text-neutral-400">
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-ivory-100 text-neutral-800 leading-relaxed break-words font-sans">
                        {msg.content}
                      </div>
                    </div>
                  ))
                )}

                {hiddenCount > 0 && (
                  <div className="pt-2 text-center">
                    <span className="text-[10px] text-neutral-400 italic">
                      {hiddenCount} reflection{hiddenCount > 1 ? 's' : ''} hidden from muted visitors
                    </span>
                  </div>
                )}
              </div>

              {/* Chat Input Bar */}
              <form
                onSubmit={handleSend}
                className="p-2.5 bg-white border-t border-ivory-200 flex items-center gap-2"
              >
                <input
                  type="text"
                  maxLength={500}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type a reflection or message..."
                  className="flex-1 text-xs px-3 py-2 bg-ivory-100 border border-ivory-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-terracotta-500 font-sans"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="p-2 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-40 text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          ) : (
            /* Visitors Roster Tab with Mute/Block Controls */
            <div className="flex-1 p-3.5 overflow-y-auto space-y-2 text-xs">
              <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                Currently Exploring Sanctuary
              </span>

              {/* Local Player (Self) */}
              <div className="p-2.5 rounded-xl bg-ivory-100/80 border border-ivory-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-neutral-800">You</span>
                </div>
                <span className="text-[10px] font-medium text-neutral-500">Active</span>
              </div>

              {/* Remote Players */}
              {Array.from(activePlayers.values()).map((p) => {
                const isMuted = activeMutedIds.has(p.sessionId) || activeMutedIds.has(p.displayName);
                return (
                  <div
                    key={p.sessionId}
                    className="p-2.5 rounded-xl bg-white border border-ivory-200 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      <span className="font-semibold text-neutral-800 truncate">{p.displayName}</span>
                      {curatorDisplayName && p.displayName === curatorDisplayName && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-terracotta-100 text-terracotta-700 font-bold uppercase tracking-wider shrink-0">
                          Curator
                        </span>
                      )}
                      {isMuted && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-neutral-200 text-neutral-600 font-bold shrink-0">
                          Muted
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] text-neutral-400 capitalize hidden sm:inline">
                        {p.animationState}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleMute(p.sessionId)}
                        title={isMuted ? 'Unmute visitor chat & voice' : 'Mute visitor chat & voice'}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          isMuted
                            ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                            : 'bg-ivory-50 text-neutral-500 border-ivory-200 hover:text-neutral-800 hover:bg-ivory-100'
                        }`}
                      >
                        {isMuted ? (
                          <VolumeX className="w-3.5 h-3.5 text-amber-700" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
