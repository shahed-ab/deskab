import React from "react";
import { Plus, Search, MessageSquare, Star, Trash2, FileText, X } from "lucide-react";
import { IConversation } from "@/lib/api/chat";
import { cn } from "@/lib/utils";

interface ConversationListProps {
  conversations: IConversation[];
  activeConversationId: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onToggleStar: (id: string, currentStarred: boolean, e: React.MouseEvent) => void;
  onDeleteConversation: (id: string, e: React.MouseEvent) => void;
  isLoading: boolean;
  onCloseMobile?: () => void;
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function groupConversations(conversations: IConversation[]) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = today - 24 * 60 * 60 * 1000;
  const last7Days = today - 7 * 24 * 60 * 60 * 1000;

  const groups: Record<string, IConversation[]> = {
    Today: [],
    Yesterday: [],
    "Previous 7 days": [],
    Older: [],
  };

  for (const conv of conversations) {
    const time = new Date(conv.lastMessageAt || conv.createdAt).getTime();
    if (time >= today) {
      groups.Today.push(conv);
    } else if (time >= yesterday) {
      groups.Yesterday.push(conv);
    } else if (time >= last7Days) {
      groups["Previous 7 days"].push(conv);
    } else {
      groups.Older.push(conv);
    }
  }

  return groups;
}

export const ConversationList: React.FC<ConversationListProps> = ({
  conversations,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onSelectConversation,
  onNewChat,
  onToggleStar,
  onDeleteConversation,
  isLoading,
  onCloseMobile,
}) => {
  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const grouped = groupConversations(filtered);
  const groupOrder = ["Today", "Yesterday", "Previous 7 days", "Older"] as const;

  return (
    <div className="w-72 sm:w-80 flex-shrink-0 flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-colors">
      {/* Top Header & New Chat button */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onNewChat}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
          />
        </div>
      </div>

      {/* Grouped conversations list */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
        {isLoading && conversations.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">Loading chats...</div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center px-4">
            <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">No conversations found</p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              Start a new chat to ask questions about your documents
            </p>
          </div>
        ) : (
          groupOrder.map((groupTitle) => {
            const items = grouped[groupTitle];
            if (items.length === 0) return null;

            return (
              <div key={groupTitle} className="space-y-1">
                <div className="px-2 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                  {groupTitle}
                </div>
                <div className="space-y-0.5">
                  {items.map((conv) => {
                    const isActive = conv._id === activeConversationId;
                    const sourceCount = conv.referencedDocumentIds?.length || 0;

                    return (
                      <div
                        key={conv._id}
                        onClick={() => {
                          onSelectConversation(conv._id);
                          onCloseMobile?.();
                        }}
                        className={cn(
                          "group relative flex flex-col gap-1 px-3 py-2.5 rounded-xl cursor-pointer transition-all border",
                          isActive
                            ? "bg-indigo-50/70 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-slate-900 dark:text-white shadow-xs"
                            : "bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold truncate flex-1 leading-snug">
                            {conv.title}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 flex-shrink-0 pt-0.5">
                            {formatRelativeTime(conv.lastMessageAt || conv.createdAt)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between mt-0.5">
                          {sourceCount > 0 ? (
                            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <FileText className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                              <span>{sourceCount} sources</span>
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400 dark:text-slate-500">General search</div>
                          )}

                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={(e) => onToggleStar(conv._id, conv.starred, e)}
                              className={cn(
                                "p-1 rounded hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors",
                                conv.starred ? "opacity-100" : ""
                              )}
                              title={conv.starred ? "Unstar" : "Star"}
                            >
                              <Star
                                className={cn(
                                  "w-3.5 h-3.5",
                                  conv.starred
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                )}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => onDeleteConversation(conv._id, e)}
                              className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
