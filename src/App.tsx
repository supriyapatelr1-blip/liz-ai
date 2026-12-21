import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  Copy,
  Menu,
  Mic,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChatMessage, Conversation } from './types/chat';
import {
  createSampleConversations,
  generateLizResponse,
  generateTitleFromMessage,
} from './lib/lizEngine';
import { LizLogo, LizLogoMark } from './components/LizLogo';
import { HistorySidebar } from './components/HistorySidebar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ChatComposer } from './components/ChatComposer';
import { MessageContent } from './components/MessageContent';
import { PWAInstallButton } from './components/PWAInstallButton';

const STORAGE_KEY = 'liz_ai_history_v1';

function loadInitialConversations(): Conversation[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to sample conversations if storage is unavailable
  }
  return createSampleConversations();
}

function formatMessageTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadInitialConversations()
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Streaming state
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const streamTimerRef = useRef<number | null>(null);
  const thinkTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const isGenerating = streamingMessageId !== null;

  // Persist history to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [conversations]);

  // Cleanup timers and speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (thinkTimerRef.current) window.clearTimeout(thinkTimerRef.current);
      if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 110;
    isNearBottomRef.current = nearBottom;
    setShowScrollBottom(!nearBottom);
  }, []);

  // Auto-scroll when messages update and user is near the bottom
  useEffect(() => {
    if (isNearBottomRef.current) {
      scrollToBottom(isGenerating ? 'auto' : 'smooth');
    }
  }, [activeConversation?.messages, isGenerating, scrollToBottom]);

  const stopGeneration = useCallback(() => {
    if (thinkTimerRef.current) {
      window.clearTimeout(thinkTimerRef.current);
      thinkTimerRef.current = null;
    }
    if (streamTimerRef.current) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setStreamingMessageId(null);
  }, []);

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  const streamAssistantReply = useCallback(
    (conversationId: string, promptText: string, messageCount: number) => {
      stopGeneration();
      const assistantMsgId = makeId('msg-a');
      const fullReply = generateLizResponse(promptText, messageCount);

      // Add empty assistant placeholder immediately so user sees LIZ thinking
      const placeholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
      };

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId
            ? { ...conv, updatedAt: Date.now(), messages: [...conv.messages, placeholder] }
            : conv
        )
      );
      setStreamingMessageId(assistantMsgId);
      isNearBottomRef.current = true;

      // Brief thoughtful pause, then stream words smoothly
      thinkTimerRef.current = window.setTimeout(() => {
        const chunks = fullReply.match(/\S+\s*/g) ?? [fullReply];
        let cursor = 0;

        streamTimerRef.current = window.setInterval(() => {
          // Stream 1-2 word chunks for silky natural pacing
          const step = chunks.length > 90 ? 3 : chunks.length > 45 ? 2 : 1;
          cursor = Math.min(cursor + step, chunks.length);
          const partial = chunks.slice(0, cursor).join('');

          setConversations((prev) =>
            prev.map((conv) => {
              if (conv.id !== conversationId) return conv;
              return {
                ...conv,
                messages: conv.messages.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: partial } : m
                ),
              };
            })
          );

          if (cursor >= chunks.length) {
            if (streamTimerRef.current) {
              window.clearInterval(streamTimerRef.current);
              streamTimerRef.current = null;
            }
            setStreamingMessageId(null);
          }
        }, 34);
      }, 420);
    },
    [stopGeneration]
  );

  const handleSendMessage = useCallback(
    (text: string, viaVoice = false) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      stopSpeaking();

      const now = Date.now();
      const userMessage: ChatMessage = {
        id: makeId('msg-u'),
        role: 'user',
        content: cleaned,
        timestamp: now,
        viaVoice,
      };

      let targetId = activeId;
      let nextMessageCount = 1;

      if (!targetId || !conversations.some((c) => c.id === targetId)) {
        targetId = makeId('conv');
        const newConv: Conversation = {
          id: targetId,
          title: generateTitleFromMessage(cleaned),
          messages: [userMessage],
          createdAt: now,
          updatedAt: now,
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveId(targetId);
      } else {
        const existing = conversations.find((c) => c.id === targetId);
        nextMessageCount = (existing?.messages.length ?? 0) + 1;
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === targetId
              ? {
                  ...conv,
                  title:
                    conv.messages.length === 0
                      ? generateTitleFromMessage(cleaned)
                      : conv.title,
                  updatedAt: now,
                  messages: [...conv.messages, userMessage],
                }
              : conv
          )
        );
      }

      isNearBottomRef.current = true;
      streamAssistantReply(targetId, cleaned, nextMessageCount);
    },
    [activeId, conversations, stopSpeaking, streamAssistantReply]
  );

  const handleRegenerate = useCallback(() => {
    if (!activeConversation || isGenerating) return;
    const msgs = activeConversation.messages;
    if (msgs.length < 2) return;

    const lastUserIdx = [...msgs].map((m) => m.role).lastIndexOf('user');
    if (lastUserIdx === -1) return;
    const prompt = msgs[lastUserIdx].content;
    const trimmedMessages = msgs.slice(0, lastUserIdx + 1);

    stopSpeaking();
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeConversation.id
          ? { ...conv, messages: trimmedMessages, updatedAt: Date.now() }
          : conv
      )
    );

    streamAssistantReply(activeConversation.id, prompt, trimmedMessages.length);
  }, [activeConversation, isGenerating, stopSpeaking, streamAssistantReply]);

  const handleNewChat = useCallback(() => {
    stopGeneration();
    stopSpeaking();
    setActiveId(null);
    setShowScrollBottom(false);
    isNearBottomRef.current = true;
  }, [stopGeneration, stopSpeaking]);

  const handleSelectConversation = useCallback(
    (id: string) => {
      if (id !== activeId) {
        stopGeneration();
        stopSpeaking();
        setActiveId(id);
        isNearBottomRef.current = true;
        window.setTimeout(() => scrollToBottom('auto'), 30);
      }
    },
    [activeId, stopGeneration, stopSpeaking, scrollToBottom]
  );

  const handleRenameConversation = useCallback((id: string, title: string) => {
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, title } : conv))
    );
  }, []);

  const handleDeleteConversation = useCallback(
    (id: string) => {
      if (id === activeId) {
        stopGeneration();
        stopSpeaking();
        setActiveId(null);
      }
      setConversations((prev) => prev.filter((conv) => conv.id !== id));
    },
    [activeId, stopGeneration, stopSpeaking]
  );

  const handleClearAll = useCallback(() => {
    stopGeneration();
    stopSpeaking();
    setConversations([]);
    setActiveId(null);
  }, [stopGeneration, stopSpeaking]);

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === msg.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleToggleSpeak = (msg: ChatMessage) => {
    if (!('speechSynthesis' in window)) return;

    if (speakingId === msg.id) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    const plainText = msg.content
      .replace(/```[\s\S]*?```/g, 'Code snippet omitted.')
      .replace(/[*`#]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!plainText) return;

    const utterance = new SpeechSynthesisUtterance(plainText);
    utterance.rate = 1.02;
    utterance.pitch = 1.0;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-[#06070D] text-[#EEF0F8]">
      {/* Subtle global ambient purple/blue corner lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full opacity-25 blur-[110px]"
          style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-36 -right-28 h-[460px] w-[460px] rounded-full opacity-20 blur-[120px]"
          style={{ background: 'radial-gradient(circle, #2563EB 0%, transparent 70%)' }}
        />
      </div>

      {/* Collapsible / Persistent Message History Sidebar */}
      <HistorySidebar
        conversations={conversations}
        activeId={activeId}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        onRename={handleRenameConversation}
        onDelete={handleDeleteConversation}
        onClearAll={handleClearAll}
      />

      {/* Main Chat Stage */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Clean single-row top bar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-400/10 bg-[#06070D]/78 px-3.5 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#A9B3CE] transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] lg:hidden"
              aria-label="Open message history"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="lg:hidden">
              <LizLogo size="sm" />
            </div>

            {activeConversation ? (
              <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
                <h2 className="truncate font-display text-[15.5px] font-medium text-[#EEF0F8]">
                  {activeConversation.title}
                </h2>
                <span className="shrink-0 text-xs text-[#6E7896] tabular-nums">
                  {activeConversation.messages.length === 1
                    ? '1 message'
                    : `${activeConversation.messages.length} messages`}
                </span>
              </div>
            ) : (
              <div className="hidden lg:flex items-center">
                <span className="font-display text-[15px] font-medium text-[#C5CDE4]">
                  New conversation
                </span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="lg:hidden">
              <PWAInstallButton variant="header" />
            </div>
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-slate-400/16 bg-[#101425]/85 px-3.5 text-xs font-semibold text-[#E8ECFA] transition-all duration-150 hover:border-[#8B5CF6]/45 hover:bg-[#161B32] hover:text-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              <Plus className="h-3.5 w-3.5 text-[#A78BFA]" />
              <span>New Chat</span>
            </button>
          </div>
        </header>

        {/* Scrollable Chat Viewport or Welcome Hero */}
        {!activeConversation || activeConversation.messages.length === 0 ? (
          <WelcomeScreen onSelectPrompt={(prompt) => handleSendMessage(prompt)} />
        ) : (
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="liz-scroll relative flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-8"
          >
            <div className="mx-auto flex w-full max-w-[820px] flex-col gap-6 sm:gap-7">
              {activeConversation.messages.map((msg, index) => {
                const isUser = msg.role === 'user';
                const isStreamingThis = msg.id === streamingMessageId;
                const isLastAssistant =
                  !isUser && index === activeConversation.messages.length - 1;

                if (isUser) {
                  return (
                    <article
                      key={msg.id}
                      className="animate-liz-message flex flex-col items-end"
                    >
                      <div className="max-w-[86%] rounded-2xl rounded-br-md border border-[#8B5CF6]/28 bg-gradient-to-br from-[#2B1F54]/85 via-[#1C2147]/90 to-[#16274D]/88 px-4 py-3 text-[15px] leading-relaxed text-[#F5F7FF] shadow-[0_10px_28px_-16px_rgba(124,58,237,0.55)] sm:max-w-[74%] sm:px-5 sm:py-3.5">
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5 px-1 text-[11.5px] text-[#737D9C] tabular-nums">
                        {msg.viaVoice && (
                          <>
                            <span className="inline-flex items-center gap-1 text-[#A78BFA]/90">
                              <Mic className="h-3 w-3" aria-hidden="true" />
                              Voice
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{formatMessageTime(msg.timestamp)}</span>
                      </div>
                    </article>
                  );
                }

                return (
                  <article
                    key={msg.id}
                    className="animate-liz-message group flex items-start gap-3 sm:gap-4"
                  >
                    <div className="mt-0.5 shrink-0">
                      <LizLogoMark size={34} animated={isStreamingThis} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <span className="font-display text-[13.5px] font-semibold tracking-[0.04em] text-[#F1F3FC]">
                          LIZ AI
                        </span>
                        <span className="text-[11.5px] text-[#6F7896] tabular-nums">
                          {formatMessageTime(msg.timestamp)}
                        </span>
                      </div>

                      <div className="rounded-2xl rounded-tl-md border border-slate-400/12 bg-[#0D1120]/82 px-4 py-3.5 sm:px-5 sm:py-4">
                        <MessageContent content={msg.content} isStreaming={isStreamingThis} />
                      </div>

                      {/* Message actions */}
                      {!isStreamingThis && msg.content && (
                        <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-[#7E88A8] transition-opacity duration-150 sm:opacity-75 sm:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 transition-colors hover:bg-white/[0.06] hover:text-[#EEF0F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#60A5FA]" />
                                <span className="text-[#60A5FA]">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          {'speechSynthesis' in window && (
                            <button
                              type="button"
                              onClick={() => handleToggleSpeak(msg)}
                              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${
                                speakingId === msg.id
                                  ? 'text-[#C4B5FD] bg-[#8B5CF6]/15'
                                  : 'hover:text-[#EEF0F8]'
                              }`}
                            >
                              {speakingId === msg.id ? (
                                <>
                                  <VolumeX className="h-3.5 w-3.5" />
                                  <span>Stop audio</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="h-3.5 w-3.5" />
                                  <span>Read aloud</span>
                                </>
                              )}
                            </button>
                          )}

                          {isLastAssistant && !isGenerating && (
                            <button
                              type="button"
                              onClick={handleRegenerate}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 transition-colors hover:bg-white/[0.06] hover:text-[#EEF0F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Regenerate</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}

              <div ref={messagesEndRef} className="h-2" />
            </div>

            {/* Jump to bottom button when scrolled up */}
            {showScrollBottom && (
              <div className="pointer-events-none sticky bottom-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    isNearBottomRef.current = true;
                    scrollToBottom('smooth');
                  }}
                  aria-label="Scroll to latest message"
                  className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-400/20 bg-[#12162A]/92 px-3.5 text-xs font-medium text-[#E6EBF9] shadow-lg backdrop-blur-md transition-all hover:border-[#8B5CF6]/55 hover:text-white"
                >
                  <ArrowDown className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>Latest</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Fixed bottom chat composer */}
        <footer className="shrink-0 bg-gradient-to-t from-[#06070D] via-[#06070D]/92 to-transparent">
          <ChatComposer
            onSend={handleSendMessage}
            onStop={stopGeneration}
            isGenerating={isGenerating}
          />
        </footer>
      </div>
    </div>
  );
}
