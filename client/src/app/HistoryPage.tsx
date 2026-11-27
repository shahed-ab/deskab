import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  Download,
  Calendar,
  FolderArchive,
  ArrowUpDown,
  Star,
  Trash2,
  ArrowRight,
  Clock,
  MessageSquare,
  FileText,
  CheckCircle2,
  Share2,
  Sparkles,
  AlertCircle,
  X,
  FileQuestion,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  IConversation,
  IConversationStats,
  getConversationsApi,
  getConversationStatsApi,
  updateConversationApi,
  deleteConversationApi,
} from "@/lib/api/chat";
import { getDocumentsApi, DocumentItem } from "@/lib/api/documents";

export const HistoryPage: React.FC = () => {
  const { accessToken } = useAuth();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Stats & documents state
  const [stats, setStats] = useState<IConversationStats | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);

  // List & filter state
  const [conversations, setConversations] = useState<IConversation[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"all" | "starred">("all");
  const [dateRange, setDateRange] = useState<"all" | "today" | "7d" | "30d">("all");
  const [selectedDocId, setSelectedDocId] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "most_messages">("newest");

  // Interaction feedback states
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    conversation: IConversation | null;
    isDeleting: boolean;
  }>({
    isOpen: false,
    conversation: null,
    isDeleting: false,
  });

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Global Cmd+K / Ctrl+K keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Fetch stats and documents list once
  const loadStatsAndDocs = async () => {
    if (!accessToken) return;
    try {
      const [statsData, docsData] = await Promise.all([
        getConversationStatsApi(accessToken).catch(() => null),
        getDocumentsApi(accessToken, { limit: 100 }).catch(() => null),
      ]);
      if (statsData) setStats(statsData);
      if (docsData?.documents) setDocuments(docsData.documents);
    } catch (err) {
      console.error("Failed to fetch history stats or documents:", err);
    }
  };

  useEffect(() => {
    loadStatsAndDocs();
  }, [accessToken]);

  // Fetch conversations when filters/page change
  const loadConversations = async () => {
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const res = await getConversationsApi(accessToken, {
        q: debouncedSearch.trim() || undefined,
        starred: activeTab === "starred" ? true : undefined,
        documentId: selectedDocId !== "all" ? selectedDocId : undefined,
        dateRange: dateRange !== "all" ? dateRange : undefined,
        sort: sortBy,
        page,
        limit: 9,
      });
      setConversations(res.conversations || []);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages || 1);
    } catch (err) {
      console.error("Failed to load conversations:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [accessToken, debouncedSearch, activeTab, dateRange, selectedDocId, sortBy, page]);

  // Toggle star
  const handleToggleStar = async (conv: IConversation, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!accessToken) return;
    const newStarred = !conv.starred;
    // Optimistic UI update
    setConversations((prev) =>
      prev.map((c) => (c._id === conv._id ? { ...c, starred: newStarred } : c))
    );
    if (stats) {
      setStats({
        ...stats,
        starredCount: Math.max(0, stats.starredCount + (newStarred ? 1 : -1)),
      });
    }

    try {
      await updateConversationApi(accessToken, conv._id, { starred: newStarred });
    } catch (err) {
      console.error("Failed to update star status:", err);
      // Revert if error
      setConversations((prev) =>
        prev.map((c) => (c._id === conv._id ? { ...c, starred: !newStarred } : c))
      );
    }
  };

  // Copy link
  const handleCopyLink = (conv: IConversation, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/chat/${conv._id}`;
    navigator.clipboard.writeText(url);
    showToast("Link copied to clipboard!");
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  // Delete conversation
  const confirmDelete = async () => {
    if (!accessToken || !deleteModal.conversation) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));
    try {
      await deleteConversationApi(accessToken, deleteModal.conversation._id);
      setDeleteModal({ isOpen: false, conversation: null, isDeleting: false });
      showToast("Conversation deleted");
      loadConversations();
      loadStatsAndDocs();
    } catch (err) {
      console.error("Failed to delete conversation:", err);
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      showToast("Failed to delete conversation");
    }
  };

  // Export audit log
  const handleExportAuditLog = () => {
    const exportData = {
      exportedAt: new Date().toISOString(),
      workspaceStats: stats,
      totalConversations: total,
      conversations: conversations.map((c) => ({
        id: c._id,
        title: c.title,
        starred: c.starred,
        messageCount: c.messageCount,
        firstQuestion: c.firstQuestion,
        citations: c.citations,
        createdAt: c.createdAt,
        lastMessageAt: c.lastMessageAt,
      })),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `deskab-audit-log-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Audit log exported successfully!");
  };

  // Date formatting helpers
  const formatCardTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      const timeStr = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      const dayName = d.toLocaleDateString([], { weekday: "short" });

      if (diffDays === 0) {
        return `Today, ${timeStr}`;
      } else if (diffDays === 1) {
        return `Yesterday, ${timeStr}`;
      } else if (diffDays < 7) {
        return `${diffDays} days ago (${dayName}, ${timeStr})`;
      } else {
        return `${d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}, ${timeStr}`;
      }
    } catch {
      return dateStr;
    }
  };

  // Group conversations by date bucket (Today, Yesterday, Last 7 days, Earlier)
  const groupedConversations = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
    const startOf7Days = startOfToday - 6 * 24 * 60 * 60 * 1000;

    const groups: {
      key: string;
      label: string;
      items: IConversation[];
    }[] = [
      { key: "today", label: "Today", items: [] },
      { key: "yesterday", label: "Yesterday", items: [] },
      { key: "last7days", label: "Last 7 days", items: [] },
      { key: "earlier", label: "Earlier", items: [] },
    ];

    for (const conv of conversations) {
      const time = new Date(conv.lastMessageAt || conv.createdAt).getTime();
      if (time >= startOfToday) {
        groups[0].items.push(conv);
      } else if (time >= startOfYesterday) {
        groups[1].items.push(conv);
      } else if (time >= startOf7Days) {
        groups[2].items.push(conv);
      } else {
        groups[3].items.push(conv);
      }
    }

    return groups.filter((g) => g.items.length > 0);
  }, [conversations]);

  const clearFilters = () => {
    setSearchQuery("");
    setDateRange("all");
    setSelectedDocId("all");
    setSortBy("newest");
    setActiveTab("all");
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 transition-colors duration-200">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 dark:bg-slate-800 text-white text-sm px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>KNOWLEDGE SESSION RETRIEVAL</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Chat History</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Review past conversations, search through historical queries, and trace document
            citations across sessions.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={handleExportAuditLog}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Export Audit Log</span>
          </button>

          <Link
            to="/chat"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Session</span>
          </Link>
        </div>
      </div>

      {/* 3 Metric Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Total Conversations */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex items-start gap-4 transition-colors">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Conversations</p>
            <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {stats ? `${stats.totalConversations} sessions` : `${total} sessions`}
              </span>
              <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900">
                +{stats?.conversationsThisWeek ?? 0} this week
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Sources Referenced */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex items-start gap-4 transition-colors">
          <div className="p-3 bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Sources Referenced</p>
            <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {stats?.uniqueSourcesReferenced ?? 0} enterprise docs
              </span>
              <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-100 dark:border-sky-900">
                {stats?.totalDocs ?? documents.length} total staged
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Questions Resolved / Helpful */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex items-start gap-4 transition-colors">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Questions Resolved</p>
            <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {stats?.helpfulCount ?? 0} verified answers
              </span>
              <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900">
                {stats && stats.totalAssistantCount > 0
                  ? `${Math.round((stats.helpfulCount / stats.totalAssistantCount) * 100)}% helpful`
                  : "100% verified"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs p-4 space-y-3.5 transition-colors">
        {/* Search Input with ⌘K Badge */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations, questions, or referenced docs..."
            className="w-full pl-10 pr-12 py-2 bg-slate-50/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded shadow-2xs pointer-events-none">
            <span>⌘K</span>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
          {/* Tabs: All Conversations / Starred */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => {
                setActiveTab("all");
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-2 ${
                activeTab === "all"
                  ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-xs font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <span>All Conversations</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  activeTab === "all"
                    ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                {stats?.totalConversations ?? total}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab("starred");
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-2 ${
                activeTab === "starred"
                  ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-xs font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <span>Starred / Pinned</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  activeTab === "starred"
                    ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                {stats?.starredCount ?? 0}
              </span>
            </button>
          </div>

          {/* Right Dropdowns: Date Range, Document Filter, Sort */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Date Range Selector */}
            <div className="relative inline-flex items-center">
              <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 pointer-events-none" />
              <select
                value={dateRange}
                onChange={(e) => {
                  setDateRange(e.target.value as "all" | "today" | "7d" | "30d");
                  setPage(1);
                }}
                className="pl-8 pr-7 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer appearance-none"
              >
                <option value="all">All time</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
            </div>

            {/* Document Sources Filter */}
            <div className="relative inline-flex items-center">
              <FolderArchive className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 pointer-events-none" />
              <select
                value={selectedDocId}
                onChange={(e) => {
                  setSelectedDocId(e.target.value);
                  setPage(1);
                }}
                className="pl-8 pr-7 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer appearance-none max-w-[200px] truncate"
              >
                <option value="all">
                  All sources ({stats?.totalDocs ?? documents.length} docs)
                </option>
                {documents.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.originalName}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Selector */}
            <div className="relative inline-flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as "newest" | "oldest" | "most_messages");
                  setPage(1);
                }}
                className="pl-8 pr-7 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer appearance-none"
              >
                <option value="newest">Sort: Newest first</option>
                <option value="oldest">Sort: Oldest first</option>
                <option value="most_messages">Sort: Most messages</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Conversation Cards Container */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs animate-pulse space-y-3"
            >
              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800/60 rounded w-2/3" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800/60 rounded w-1/4 mt-4" />
            </div>
          ))}
        </div>
      ) : conversations.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-12 text-center shadow-xs transition-colors">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FileQuestion className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No conversations found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1.5">
            {searchQuery || selectedDocId !== "all" || dateRange !== "all" || activeTab === "starred"
              ? "We couldn't find any conversations matching your filters. Try clearing filters or using different keywords."
              : "You haven't started any chat sessions yet. Ask your first question to query your indexed knowledge base."}
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            {searchQuery || selectedDocId !== "all" || dateRange !== "all" || activeTab === "starred" ? (
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                Clear all filters
              </button>
            ) : null}
            <Link
              to="/chat"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Start new chat</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedConversations.map((group) => (
            <div key={group.key} className="space-y-3">
              {/* Group Title Header */}
              <div className="flex items-center gap-2 px-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{group.label}</h3>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {group.items.length} {group.items.length === 1 ? "session" : "sessions"}
                </span>
              </div>

              {/* Cards in this Date Group */}
              <div className="space-y-3">
                {group.items.map((conv) => (
                  <div
                    key={conv._id}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 p-4 sm:p-5 shadow-xs hover:shadow-sm transition-all group"
                  >
                    {/* Top Row: Title, Badges, and Action Icons */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          to={`/chat/${conv._id}`}
                          className="text-sm sm:text-base font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors line-clamp-1"
                        >
                          {conv.title}
                        </Link>

                        {conv.hasCitations ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            <span>Verified citations</span>
                          </span>
                        ) : conv.isResolved ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                            <span>Resolved</span>
                          </span>
                        ) : null}
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => handleToggleStar(conv, e)}
                          title={conv.starred ? "Unstar" : "Star"}
                          className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              conv.starred ? "fill-amber-400 text-amber-500" : ""
                            }`}
                          />
                        </button>

                        <button
                          onClick={(e) => handleCopyLink(conv, e)}
                          title="Copy link to conversation"
                          className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteModal({
                              isOpen: true,
                              conversation: conv,
                              isDeleting: false,
                            });
                          }}
                          title="Delete conversation"
                          className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        <Link
                          to={`/chat/${conv._id}`}
                          className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors ml-1"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    {/* Middle Row: Question snippet */}
                    {conv.firstQuestion ? (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                        <span className="font-semibold text-slate-900 dark:text-white">Q: </span>
                        <span>"{conv.firstQuestion}"</span>
                      </p>
                    ) : null}

                    {/* Bottom Metadata Row: Time, Message count, Referenced Doc Chips */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-3.5">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                          <span>{formatCardTime(conv.lastMessageAt || conv.createdAt)}</span>
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                          <span>{conv.messageCount} messages</span>
                        </span>
                      </div>

                      {/* Referenced document citation chips */}
                      {conv.citations && conv.citations.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {conv.citations.slice(0, 3).map((cit, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px] border border-slate-200/60 dark:border-slate-700 max-w-[240px] truncate"
                              title={`${cit.docName}${cit.page ? ` (p.${cit.page})` : ""}`}
                            >
                              <FileText className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                              <span className="truncate">{cit.docName}</span>
                              {cit.page ? (
                                <span className="text-slate-400 dark:text-slate-500 shrink-0">(p.{cit.page})</span>
                              ) : cit.section ? (
                                <span className="text-slate-400 dark:text-slate-500 shrink-0">({cit.section})</span>
                              ) : null}
                            </span>
                          ))}
                          {conv.citations.length > 3 ? (
                            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 px-1">
                              +{conv.citations.length - 3} more
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Pagination Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <div>
              Showing <span className="font-semibold text-slate-900 dark:text-white">{(page - 1) * 9 + 1}</span>-
              <span className="font-semibold text-slate-900 dark:text-white">
                {Math.min(page * 9, total)}
              </span>{" "}
              of <span className="font-semibold text-slate-900 dark:text-white">{total}</span> conversations
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                &lt; Previous
              </button>

              {Array.from({ length: totalPages }).map((_, i) => {
                const pageNumber = i + 1;
                if (
                  pageNumber === 1 ||
                  pageNumber === totalPages ||
                  (pageNumber >= page - 1 && pageNumber <= page + 1)
                ) {
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => setPage(pageNumber)}
                      className={`min-w-8 h-8 px-2 rounded-lg text-xs font-semibold transition-colors ${
                        page === pageNumber
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                } else if (
                  (pageNumber === page - 2 && pageNumber > 1) ||
                  (pageNumber === page + 2 && pageNumber < totalPages)
                ) {
                  return (
                    <span key={pageNumber} className="px-1 text-slate-400 dark:text-slate-500">
                      ...
                    </span>
                  );
                }
                return null;
              })}

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next &gt;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && deleteModal.conversation && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <AlertCircle className="w-5 h-5" />
              </div>
              <button
                onClick={() => setDeleteModal({ isOpen: false, conversation: null, isDeleting: false })}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white">Delete conversation?</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  "{deleteModal.conversation.title}"
                </span>
                ? All messages and citation links inside this conversation will be permanently
                removed.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setDeleteModal({ isOpen: false, conversation: null, isDeleting: false })}
                disabled={deleteModal.isDeleting}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteModal.isDeleting}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors"
              >
                {deleteModal.isDeleting ? "Deleting..." : "Delete conversation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};