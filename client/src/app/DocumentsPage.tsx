import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  UploadCloud,
  FileText,
  FileCode,
  Database,
  Trash2,
  Eye,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Search,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  DocumentItem,
  DocumentStats,
  DocumentCounts,
  getDocumentsApi,
  getDocumentStatsApi,
  uploadDocumentsApi,
  retryDocumentApi,
  deleteDocumentApi,
  getDocumentFileUrl,
} from "@/lib/api/documents";

export const DocumentsPage: React.FC = () => {
  const { accessToken } = useAuth();

  // State
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [counts, setCounts] = useState<DocumentCounts>({
    all: 0,
    pdf: 0,
    docx: 0,
    markdown: 0,
    failed: 0,
  });
  const [stats, setStats] = useState<DocumentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [selectedType, setSelectedType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Uploading state
  const [isDragging, setIsDragging] = useState(false);
  const [activeUpload, setActiveUpload] = useState<{
    fileName: string;
    sizeFormatted: string;
    progress: number;
    stageText: string;
  } | null>(null);

  // Modals & Selection
  const [deleteDocId, setDeleteDocId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showEmptyPreview, setShowEmptyPreview] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load documents and stats
  const fetchAllData = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [docsData, statsData] = await Promise.all([
        getDocumentsApi(accessToken, {
          type: selectedType,
          q: searchQuery,
          sort: sortBy,
          page,
          limit: 10,
        }),
        getDocumentStatsApi(accessToken),
      ]);

      setDocuments(docsData.documents);
      setCounts(docsData.counts);
      setTotalPages(docsData.totalPages);
      setTotalCount(docsData.total);
      setStats(statsData);
      window.dispatchEvent(new Event("documentsUpdated"));
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [accessToken, selectedType, searchQuery, sortBy, page]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Polling every 2s if any document is processing
  useEffect(() => {
    const hasProcessing = documents.some((d) => d.status === "processing" || d.status === "uploading");
    if (!hasProcessing) return;

    const interval = setInterval(() => {
      fetchAllData();
    }, 2000);

    return () => clearInterval(interval);
  }, [documents, fetchAllData]);

  // Handle file uploads
  const handleFiles = async (files: FileList | File[]) => {
    if (!accessToken || !files || files.length === 0) return;

    const fileList = Array.from(files);
    const first = fileList[0];
    const sizeMb = (first.size / (1024 * 1024)).toFixed(1);

    setActiveUpload({
      fileName: first.name,
      sizeFormatted: `${sizeMb} MB`,
      progress: 25,
      stageText: "Uploading & tokenizing chunks (25%)... ETA ~4s",
    });

    try {
      // Simulate visual progress update
      const progressTimer = setInterval(() => {
        setActiveUpload((prev) => {
          if (!prev) return null;
          const next = Math.min(prev.progress + 20, 85);
          return {
            ...prev,
            progress: next,
            stageText:
              next > 60
                ? `Embedding vector chunks (${next}%)... ETA ~2s`
                : `Uploading & tokenizing chunks (${next}%)... ETA ~4s`,
          };
        });
      }, 500);

      await uploadDocumentsApi(accessToken, fileList);
      clearInterval(progressTimer);

      setActiveUpload({
        fileName: first.name,
        sizeFormatted: `${sizeMb} MB`,
        progress: 100,
        stageText: "Ingestion pipeline active (processing chunks in background)...",
      });

      setTimeout(() => {
        setActiveUpload(null);
      }, 1500);

      await fetchAllData();
    } catch (err: unknown) {
      setActiveUpload(null);
      setError(err instanceof Error ? err.message : "Upload failed");
    }
  };

  // Drag & drop handlers
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  // Retry document
  const handleRetry = async (docId: string) => {
    if (!accessToken) return;
    try {
      await retryDocumentApi(accessToken, docId);
      await fetchAllData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Retry failed");
    }
  };

  // Delete document
  const confirmDelete = async () => {
    if (!accessToken || !deleteDocId) return;
    try {
      await deleteDocumentApi(accessToken, deleteDocId);
      setDeleteDocId(null);
      await fetchAllData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  // Selection toggle
  const toggleSelectAll = () => {
    if (selectedIds.size === documents.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(documents.map((d) => d._id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  // Helper formatters
  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return "0 KB";
    if (bytes >= 1024 * 1024 * 1024) {
      return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    }
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    return `${Math.round(bytes / 1024)} KB`;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    if (isToday) {
      return `Today, ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    }
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return `Yesterday, ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    }
    return date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  };

  const getDocIcon = (ext: string) => {
    const clean = ext.toLowerCase();
    if (clean === "pdf") {
      return (
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 border border-red-100 font-bold text-xs shadow-sm">
          PDF
        </div>
      );
    }
    if (clean === "docx") {
      return (
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 font-bold text-xs shadow-sm">
          DOCX
        </div>
      );
    }
    if (clean === "md" || clean === "markdown") {
      return (
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 border border-purple-100 font-bold text-xs shadow-sm">
          <FileCode className="h-5 w-5" />
        </div>
      );
    }
    return (
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 border border-slate-200 font-bold text-xs shadow-sm">
        <FileText className="h-5 w-5" />
      </div>
    );
  };

  const quotaPercent = stats
    ? Math.min(100, Math.round((stats.storageUsedBytes / (stats.storageQuotaBytes || 1)) * 100))
    : 0;

  const availableBytes = stats ? Math.max(0, stats.storageQuotaBytes - stats.storageUsedBytes) : 0;

  return (
    <div className="space-y-6 pb-12 transition-colors duration-200">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Documents</h1>
            <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-3 py-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 border border-indigo-100/60 dark:border-indigo-900">
              {stats?.totalDocuments ?? 0} files
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage enterprise knowledge base files, vector indexing pipeline, and chunked high-density source embeddings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors focus:ring-2 focus:ring-indigo-500/20"
          >
            <UploadCloud className="h-4 w-4" />
            Upload documents
          </button>
        </div>
      </div>

      {/* Error alert if any */}
      {error && (
        <div className="flex items-center justify-between rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 p-4 text-sm text-red-700 dark:text-red-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-500 dark:text-red-400" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 dark:hover:text-red-300">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Quota & Storage Bar Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-slate-900 dark:text-white">
                  {formatBytes(stats?.storageUsedBytes || 0)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  of {formatBytes(stats?.storageQuotaBytes || 500 * 1024 * 1024)} limit ({quotaPercent}%)
                </span>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Enterprise Vector Quota</p>
            </div>
          </div>

          <div className="flex-1 max-w-xl px-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(quotaPercent, 2)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{formatBytes(availableBytes)} available</span>
              <span>Tier: Multi-tenant High Perf</span>
            </div>
          </div>

          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {(stats?.totalChunksIndexed ?? 0).toLocaleString()} Chunks indexed
            </span>
          </div>
        </div>
      </div>

      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        multiple
        accept=".pdf,.docx,.txt,.md,.markdown"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleFiles(e.target.files);
        }}
      />

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 sm:p-10 text-center transition-all cursor-pointer ${
          isDragging
            ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30"
            : "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-slate-50 dark:hover:bg-slate-800/40"
        }`}
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shadow-xs group-hover:scale-105 transition-transform">
          <UploadCloud className="h-7 w-7" />
        </div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Drag and drop company documents here, or{" "}
          <span className="text-indigo-600 dark:text-indigo-400 hover:underline">browse files</span>
        </h3>
        <p className="mt-1.5 max-w-lg text-xs text-slate-500 dark:text-slate-400">
          Supports PDF, DOCX, TXT, MD up to 10MB each. Automatic OCR, semantic cleansing, and dense vector chunking enabled.
        </p>

        {/* Format Chips */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {["PDF", "DOCX", "MARKDOWN", "TXT"].map((fmt) => (
            <span
              key={fmt}
              className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 shadow-2xs"
            >
              {fmt}
            </span>
          ))}
          <span className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            CSV
          </span>
        </div>
      </div>

      {/* Live Uploading Progress Banner (matches screenshot) */}
      {activeUpload && (
        <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-4 shadow-xs animate-fadeIn transition-colors">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 font-bold text-xs border border-red-100 dark:border-red-900">
                PDF
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{activeUpload.fileName}</span>
                  <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {activeUpload.sizeFormatted}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>{activeUpload.stageText}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{activeUpload.progress}%</span>
              <button
                onClick={() => setActiveUpload(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${activeUpload.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Filter Tabs & Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: "All", count: counts.all },
            { id: "pdf", label: "PDF", count: counts.pdf },
            { id: "docx", label: "DOCX", count: counts.docx },
            { id: "markdown", label: "Markdown", count: counts.markdown },
            { id: "failed", label: "Failed", count: counts.failed },
          ].map((tab) => {
            const isActive = selectedType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setSelectedType(tab.id);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    isActive ? "bg-indigo-700 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}

          {/* Toggle for Design empty state preview */}
          <button
            onClick={() => setShowEmptyPreview(!showEmptyPreview)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium border transition-colors ${
              showEmptyPreview
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-500 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Empty State View</span>
          </button>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter list..."
              className="h-9 w-60 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 dark:text-slate-500">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
            >
              <option value="newest">Newest uploaded</option>
              <option value="oldest">Oldest uploaded</option>
              <option value="name">Name (A-Z)</option>
              <option value="size">Size (largest)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Document Table / Empty State */}
      {showEmptyPreview || (documents.length === 0 && !loading) ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-12 text-center shadow-xs transition-colors">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mb-4">
            <FileText className="h-7 w-7 text-indigo-500" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">No documents found</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {searchQuery || selectedType !== "all"
              ? "No files match your current filters. Try resetting the search or category."
              : "Upload policies, runbooks, or contracts to begin asking questions with verified citations."}
          </p>
          <button
            onClick={() => {
              setShowEmptyPreview(false);
              setSelectedType("all");
              setSearchQuery("");
              fileInputRef.current?.click();
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <UploadCloud className="h-4 w-4" />
            Upload first document
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs transition-colors">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/60 text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
                  <th className="py-3.5 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === documents.length && documents.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500/20"
                    />
                  </th>
                  <th className="py-3.5 px-4">DOCUMENT TITLE</th>
                  <th className="py-3.5 px-4">SIZE</th>
                  <th className="py-3.5 px-4">UPLOADED</th>
                  <th className="py-3.5 px-4">EMBEDDINGS</th>
                  <th className="py-3.5 px-4">PIPELINE STATUS</th>
                  <th className="py-3.5 pr-6 pl-4 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {documents.map((doc) => {
                  const isChecked = selectedIds.has(doc._id);
                  return (
                    <tr
                      key={doc._id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors ${
                        isChecked ? "bg-indigo-50/30 dark:bg-indigo-950/30" : ""
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-4 pl-5 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(doc._id)}
                          className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500/20"
                        />
                      </td>

                      {/* Title & Metadata */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          {getDocIcon(doc.ext)}
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer line-clamp-1">
                              {doc.originalName}
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                              <span>
                                {doc.pageCount} {doc.pageCount === 1 ? "page" : "pages"}
                              </span>
                              {doc.tag && (
                                <>
                                  <span>•</span>
                                  <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium text-slate-600 dark:text-slate-300">
                                    {doc.tag}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Size */}
                      <td className="py-4 px-4 font-medium text-slate-700 dark:text-slate-300">
                        {formatBytes(doc.sizeBytes)}
                      </td>

                      {/* Uploaded Date */}
                      <td className="py-4 px-4 text-slate-500 dark:text-slate-400">{formatDate(doc.createdAt)}</td>

                      {/* Embeddings / Chunks */}
                      <td className="py-4 px-4">
                        <div className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                          <Sparkles className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                          <span>{doc.chunkCount.toLocaleString()} chunks</span>
                        </div>
                      </td>

                      {/* Pipeline Status */}
                      <td className="py-4 px-4">
                        {doc.status === "ready" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            Ready
                          </span>
                        )}

                        {doc.status === "processing" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600 dark:text-blue-400" />
                            {doc.progress || 35}% indexed
                          </span>
                        )}

                        {doc.status === "failed" && (
                          <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 dark:bg-red-950/50 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:text-red-400 border border-red-200/50 dark:border-red-800">
                              <AlertCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                              Failed
                            </span>
                            <div className="mt-1">
                              <p className="text-[10px] text-red-500 dark:text-red-400 font-medium">
                                {doc.errorMessage || doc.errorCode || "Ingestion error"}
                              </p>
                              <button
                                onClick={() => handleRetry(doc._id)}
                                className="mt-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                              >
                                Retry chunking
                              </button>
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 pr-6 pl-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {doc.status === "failed" && (
                            <button
                              onClick={() => handleRetry(doc._id)}
                              title="Retry ingestion"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                            >
                              <RotateCcw className="h-4 w-4" />
                            </button>
                          )}
                          <a
                            href={getDocumentFileUrl(doc._id)}
                            target="_blank"
                            rel="noreferrer"
                            title="View source document"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                          >
                            <Eye className="h-4 w-4" />
                          </a>
                          <button
                            onClick={() => setDeleteDocId(doc._id)}
                            title="Delete document"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 dark:border-slate-800 px-6 py-4 text-xs text-slate-500 dark:text-slate-400 gap-3">
            <div>
              Showing {Math.min(1, totalCount)}-{Math.min(documents.length, totalCount)} of{" "}
              {totalCount} documents
            </div>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>

              {Array.from({ length: totalPages }).map((_, idx) => {
                const p = idx + 1;
                const isCurrent = p === page;
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`h-8 w-8 rounded-lg font-semibold transition-colors ${
                      isCurrent
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteDocId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150 transition-colors">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete document?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">This action cannot be undone.</p>
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Deleting this document will remove its source file, all generated vector chunks, and index embeddings from Atlas. Existing citations will show as 'source deleted'.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteDocId(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 shadow-sm transition-colors"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
