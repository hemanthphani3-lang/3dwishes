import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Users, Send, X, Wifi, WifiOff } from 'lucide-react';
import type { ChatMessageBroadcastDTO, PlayerStateDTO } from '@experience-platform/multiplayer-protocol';
import type { MultiplayerConnectionStatus } from './useMultiplayerClient';

export interface MultiplayerChatDrawerProps {
  connectionStatus: MultiplayerConnectionStatus;
  activePlayers: Map<string, PlayerStateDTO>;
  chatMessages: ChatMessageBroadcastDTO[];
  onSendMessage: (content: string) => void;
  curatorDisplayName?: string;
  isOpen: boolean;
  onToggle: () => void;
}

export function MultiplayerChatDrawer({
  connectionStatus,
  activePlayers,
  chatMessages,
  onSendMessage,
  curatorDisplayName,
  isOpen,
  onToggle,
}: MultiplayerChatDrawerProps) {
  const [activeTab, setActiveTab] = useState<'chat' | 'visitors'>('chat');
  const [inputText, setInputText] = useState('');
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom on new message
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const visitorCount = activePlayers.size + 1; // including self

  return (
    <>
      {/* Floating Toggle Pill Button when closed */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          className="fixed bottom-6 right-6 z-30 px-3.5 py-2.5 bg-neutral-900/90 hover:bg-neutral-900 text-white rounded-full shadow-xl border border-white/15 flex items-center gap-2.5 text-xs font-semibold backdrop-blur-md transition-all cursor-pointer hover:scale-105"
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
        <div className="fixed bottom-6 right-6 z-40 w-80 sm:w-96 h-[460px] bg-white/95 backdrop-blur-xl border border-ivory-300 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="p-3.5 bg-ivory-100/90 border-b border-ivory-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'chat'
                    ? 'bg-neutral-900 text-white shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Chat</span>
                {chatMessages.length > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-400 text-neutral-900 font-bold">
                    {chatMessages.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('visitors')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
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
                className="p-1 text-neutral-400 hover:text-neutral-700 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'chat' ? (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Message History */}
              <div
                ref={chatScrollRef}
                className="flex-1 p-3.5 overflow-y-auto space-y-2.5 text-xs select-text"
              >
                {chatMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-4 text-neutral-400">
                    <MessageSquare className="w-8 h-8 text-neutral-300 mb-2" />
                    <p className="font-serif italic">Gallery chat is open.</p>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      Share memories and reflections with fellow visitors.
                    </p>
                  </div>
                ) : (
                  chatMessages.map((msg) => (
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
                  className="p-2 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-40 text-white transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          ) : (
            /* Visitors Roster Tab */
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
              {Array.from(activePlayers.values()).map((p) => (
                <div
                  key={p.sessionId}
                  className="p-2.5 rounded-xl bg-white border border-ivory-200 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="font-semibold text-neutral-800">{p.displayName}</span>
                    {curatorDisplayName && p.displayName === curatorDisplayName && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-terracotta-100 text-terracotta-700 font-bold uppercase tracking-wider">
                        Curator
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-neutral-400 capitalize">
                    {p.animationState}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
