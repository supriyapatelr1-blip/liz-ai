import React, { useMemo, useState } from 'react';
import {
  Check,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Conversation } from '../types/chat';
import { LizLogo } from './LizLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface HistorySidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

function getDateBucket(timestamp: number): 'Today' | 'Yesterday' | 'Previous 7 days' | 'Earlier' {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 1000 * 60 * 60 * 24;
  const startOfWeek = startOfToday - 1000 * 60 * 60 * 24 * 7;

  if (timestamp >= startOfToday) return 'Today';
  if (timestamp >= startOfYesterday) return 'Yesterday';
  if (timestamp >= startOfWeek) return 'Previous 7 days';
  return 'Earlier';
}

function formatRelativeTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  conversations,
  activeId,
  isOpen,
  onClose,
  onSelect,
  onNewChat,
  onRename,
  onDelete,
  onClearAll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const grouped = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = conversations
      .filter((conv) => {
        if (!query) return true;
        if (conv.title.toLowerCase().includes(query)) return true;
        return conv.messages.some((m) => m.content.toLowerCase().includes(query));
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const order: Array<'Today' | 'Yesterday' | 'Previous 7 days' | 'Earlier'> = [
      'Today',
      'Yesterday',
      'Previous 7 days',
      'Earlier',
    ];
    const buckets: Record<string, Conversation[]> = {};
    for (const label of order) buckets[label] = [];
    for (const conv of filtered) {
      buckets[getDateBucket(conv.updatedAt)].push(conv);
    }

    return order
      .filter((label) => buckets[label].length > 0)
      .map((label) => ({ label, items: buckets[label] }));
  }, [conversations, searchQuery]);

  const startEditing = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const commitRename = () => {
    if (editingId && draftTitle.trim()) {
      onRename(editingId, draftTitle.trim());
    }
    setEditingId(null);
    setDraftTitle('');
  };

  return (
    <>
      {/* Mobile backdrop overlay */}
      <div
        className={`fixed inset-0 z-30 bg-black/65 backdrop-blur-sm transition-opacity duration-200 lg:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Message history"
        className={`fixed inset-y-0 left-0 z-40 flex w-[284px] max-w-[85vw] flex-col border-r border-slate-400/12 bg-[#0A0D18]/96 backdrop-blur-xl transition-transform duration-250 ease-out lg:static lg:z-10 lg:w-[272px] lg:translate-x-0 lg:bg-[#0A0D18]/85 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header inside sidebar */}
        <div className="flex h-16 shrink-0 items-center justify-between px-4">
          <button
            type="button"
            onClick={onNewChat}
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/70"
            aria-label="LIZ AI home"
          >
            <LizLogo size="sm" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#9BA5C2] transition-colors hover:bg-white/6 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/70 lg:hidden"
            aria-label="Close history sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* New chat primary action */}
        <div className="px-3.5 pb-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="group flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_-10px_rgba(124,58,237,0.75)] transition-all duration-150 hover:brightness-110 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]"
          >
            <Plus className="h-4 w-4 transition-transform duration-150 group-hover:rotate-90" />
            <span className="whitespace-nowrap">New Chat</span>
          </button>
        </div>

        {/* Search history */}
        <div className="px-3.5 pb-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F7896]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search history…"
              aria-label="Search message history"
              className="h-10 w-full rounded-xl border border-slate-400/12 bg-[#101425] pl-9 pr-8 text-[13.5px] text-[#E6EBF9] placeholder-[#6F7896] transition-colors focus:border-[#8B5CF6]/55 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[#858EAD] hover:bg-white/6 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Section heading */}
        <div className="flex items-center justify-between px-4 pb-2 pt-1 text-xs font-medium text-[#7D87A6]">
          <span>Message History</span>
          <span className="tabular-nums text-[#67718E]">{conversations.length}</span>
        </div>

        {/* Scrollable conversation list */}
        <nav className="liz-scroll flex-1 overflow-y-auto px-2.5 pb-4">
          {grouped.length === 0 ? (
            <div className="px-3 py-10 text-center">
              <MessageSquare className="mx-auto mb-2.5 h-6 w-6 text-[#555E7B]" aria-hidden="true" />
              <p className="text-[13px] font-medium text-[#A3ADC9]">
                {searchQuery ? 'No matching chats' : 'No saved chats yet'}
              </p>
              <p className="mt-1 text-xs text-[#6E7896]">
                {searchQuery
                  ? 'Try a different keyword.'
                  : 'Your conversations save automatically here.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {grouped.map((group) => (
                <div key={group.label}>
                  <p className="px-2.5 pb-1.5 text-[11.5px] font-medium text-[#6C7695]">
                    {group.label}
                  </p>
                  <ul className="space-y-1">
                    {group.items.map((conv) => {
                      const isActive = conv.id === activeId;
                      const isEditing = conv.id === editingId;
                      const count = conv.messages.length;

                      return (
                        <li key={conv.id}>
                          {isEditing ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                commitRename();
                              }}
                              className="flex items-center gap-1.5 rounded-xl border border-[#8B5CF6]/55 bg-[#13182B] px-2.5 py-2"
                            >
                              <input
                                type="text"
                                value={draftTitle}
                                onChange={(e) => setDraftTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') {
                                    setEditingId(null);
                                  }
                                }}
                                autoFocus
                                className="min-w-0 flex-1 bg-transparent text-[13.5px] text-white focus:outline-none"
                                aria-label="Edit conversation title"
                              />
                              <button
                                type="submit"
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#8B5CF6]/25 text-[#C4B5FD] hover:bg-[#8B5CF6]/40"
                                aria-label="Save title"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            </form>
                          ) : (
                            <div
                              className={`group relative flex items-center rounded-xl transition-all duration-150 ${
                                isActive
                                  ? 'bg-gradient-to-r from-[#8B5CF6]/22 to-[#3B82F6]/16 text-white ring-1 ring-[#8B5CF6]/32'
                                  : 'text-[#C2CAE0] hover:bg-white/[0.045] hover:text-white'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  onSelect(conv.id);
                                  onClose();
                                }}
                                className="flex min-w-0 flex-1 flex-col items-start px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/70 rounded-xl"
                              >
                                <span className="w-full truncate text-[13.5px] font-medium leading-snug pr-12">
                                  {conv.title}
                                </span>
                                <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[#7A84A3] tabular-nums">
                                  <span>{count === 1 ? '1 msg' : `${count} msgs`}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{formatRelativeTime(conv.updatedAt)}</span>
                                </span>
                              </button>

                              {/* Subtle row actions */}
                              <div
                                className={`absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5 transition-opacity duration-150 ${
                                  isActive
                                    ? 'opacity-100'
                                    : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => startEditing(conv, e)}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA4C2] hover:bg-white/10 hover:text-white"
                                  aria-label={`Rename ${conv.title}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete(conv.id);
                                  }}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA4C2] hover:bg-rose-500/18 hover:text-rose-300"
                                  aria-label={`Delete ${conv.title}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </nav>

        {/* Quiet sidebar footer */}
        <div className="shrink-0 space-y-2.5 border-t border-slate-400/10 px-4 py-3">
          <PWAInstallButton variant="sidebar" />
          {confirmClearOpen ? (
            <div className="animate-liz-fade rounded-xl border border-rose-500/25 bg-rose-500/10 p-2.5">
              <p className="text-xs font-medium text-rose-200">Clear all saved chats?</p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearOpen(false);
                  }}
                  className="flex-1 rounded-lg bg-rose-500/85 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-500"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  className="flex-1 rounded-lg bg-white/8 px-2.5 py-1.5 text-xs font-medium text-[#D6DCED] transition-colors hover:bg-white/14"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6E7896]">Saved locally</span>
              {conversations.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[#909AB8] transition-colors hover:bg-rose-500/12 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
