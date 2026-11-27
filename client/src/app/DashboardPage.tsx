import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileText,
  Database,
  MessageSquare,
  ThumbsUp,
  RefreshCw,
  Plus,
  UploadCloud,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Share2,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  getDashboardSummaryApi,
  getQuestionsOverTimeApi,
  DashboardSummaryResponse,
  QuestionsOverTimeResponse,
} from "@/lib/api/dashboard";
import { retryDocumentApi } from "@/lib/api/documents";

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHr / 24);

    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return dateString;
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

export const DashboardPage: React.FC = () => {
  const { user, accessToken } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [timeRange, setTimeRange] = useState<"7d" | "30d">("7d");
  const [timeline, setTimeline] = useState<QuestionsOverTimeResponse | null>(null);
  const [chartLoading, setChartLoading] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  // Time of day greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  const firstName = useMemo(() => {
    if (!user?.name) return "Alex";
    return user.name.trim().split(" ")[0];
  }, [user]);

  // Load dashboard summary & timeline
  useEffect(() => {
    let isMounted = true;
    const fetchDashboard = async () => {
      if (!accessToken) return;
      try {
        setLoading(true);
        const [sumRes, timeRes] = await Promise.all([
          getDashboardSummaryApi(accessToken),
          getQuestionsOverTimeApi(accessToken, timeRange),
        ]);
        if (isMounted) {
          setSummary(sumRes);
          setTimeline(timeRes);
        }
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDashboard();
    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  // Handle time range change
  const handleRangeChange = async (newRange: "7d" | "30d") => {
    setTimeRange(newRange);
    if (!accessToken) return;
    try {
      setChartLoading(true);
      const data = await getQuestionsOverTimeApi(accessToken, newRange);
      setTimeline(data);
      setHoveredIndex(null);
    } catch (err) {
      console.error("Failed to update questions timeline:", err);
    } finally {
      setChartLoading(false);
    }
  };

  // Retry document ingestion
  const handleRetryDocument = async (e: React.MouseEvent, docId: string) => {
    e.stopPropagation();
    if (!accessToken || retryingId) return;
    try {
      setRetryingId(docId);
      await retryDocumentApi(accessToken, docId);
      // Refresh summary
      const updated = await getDashboardSummaryApi(accessToken);
      setSummary(updated);
    } catch (err) {
      console.error("Failed to retry document:", err);
    } finally {
      setRetryingId(null);
    }
  };

  // SVG Area Chart calculations
  const chartData = useMemo(() => {
    if (!timeline || !timeline.data || timeline.data.length === 0) {
      return null;
    }
    const points = timeline.data;
    const counts = points.map((p) => p.count);
    const maxVal = Math.max(...counts, 5); // minimum ceiling

    const width = 800;
    const height = 180;
    const padX = 35;
    const padTop = 30;
    const padBottom = 20;
    const usableW = width - padX * 2;
    const usableH = height - padTop - padBottom;

    const coords = points.map((pt, i) => {
      const x = padX + (i / Math.max(points.length - 1, 1)) * usableW;
      const y = padTop + (1 - pt.count / maxVal) * usableH;
      return { x, y, ...pt, originalIndex: i };
    });

    // Build smooth cubic Bezier path
    let pathD = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const cp1x = prev.x + (curr.x - prev.x) / 2.5;
      const cp1y = prev.y;
      const cp2x = curr.x - (curr.x - prev.x) / 2.5;
      const cp2y = curr.y;
      pathD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
    }

    // Close path for area fill
    const lastX = coords[coords.length - 1].x;
    const firstX = coords[0].x;
    const baseY = height - padBottom + 10;
    const areaD = `${pathD} L ${lastX.toFixed(1)} ${baseY} L ${firstX.toFixed(1)} ${baseY} Z`;

    return {
      width,
      height,
      coords,
      pathD,
      areaD,
      baseY,
    };
  }, [timeline]);

  // Set default active tooltip to middle or highest point if not hovered
  const activePoint = useMemo(() => {
    if (!chartData || chartData.coords.length === 0) return null;
    if (hoveredIndex !== null && chartData.coords[hoveredIndex]) {
      return chartData.coords[hoveredIndex];
    }
    const maxIdx = chartData.coords.reduce(
      (maxI, el, idx, arr) => (el.count > arr[maxI].count ? idx : maxI),
      0
    );
    return chartData.coords[maxIdx] || chartData.coords[chartData.coords.length - 1];
  }, [chartData, hoveredIndex]);

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto pb-12 transition-colors duration-200">
      {/* 1. Header greeting & actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <span>{greeting}, {firstName}</span>
            <span role="img" aria-label="wave">👋</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Here's what happened with your company documents and customer queries today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            disabled
            title="Automated connector sync scheduled every 15 minutes"
            className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-xs sm:text-sm font-medium shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800/80 opacity-90 cursor-default transition-colors"
          >
            <RefreshCw className="h-4 w-4 text-slate-400" />
            <span>Sync Knowledge Base</span>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
            <span className="text-xs text-slate-400 font-normal hidden sm:inline">Synced 4m ago</span>
          </button>
          <Link
            to="/chat"
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-medium shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>New chat</span>
          </Link>
        </div>
      </div>

      {/* 2. Four stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Total documents */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Total documents</span>
            <div className="h-7 w-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? "..." : (summary?.stats?.totalDocuments?.value?.toLocaleString() ?? 0)}
            </div>
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-2 flex items-center gap-1">
              <span>↗</span>
              <span>{summary?.stats?.totalDocuments?.trend ?? "+0 this week"}</span>
            </p>
          </div>
        </div>

        {/* Chunks indexed */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Chunks indexed</span>
            <div className="h-7 w-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Database className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? "..." : (summary?.stats?.chunksIndexed?.value?.toLocaleString() ?? 0)}
            </div>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-2 flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              <span>{summary?.stats?.chunksIndexed?.trend ?? "0 vector embeddings"}</span>
            </p>
          </div>
        </div>

        {/* Questions asked */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Questions asked</span>
            <div className="h-7 w-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <MessageSquare className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? "..." : (summary?.stats?.questionsAsked?.value?.toLocaleString() ?? 0)}
            </div>
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-2 flex items-center gap-1">
              <span>↗</span>
              <span>{summary?.stats?.questionsAsked?.trend ?? "+0% vs last week"}</span>
            </p>
          </div>
        </div>

        {/* Answer satisfaction % */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Answer satisfaction %</span>
            <div className="h-7 w-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <ThumbsUp className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? "..." : (summary?.stats?.answerSatisfaction?.value ?? "100%")}
            </div>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-2 flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              <span>{summary?.stats?.answerSatisfaction?.trend ?? "100% cited accuracy"}</span>
            </p>
          </div>
        </div>
      </div>

      {/* 3. Area Chart: Questions asked over time */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs p-4 sm:p-6 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
              Questions Asked Over Time
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {timeline?.totalQueries?.toLocaleString() ?? 0} total queries
              </span>
              <span>•</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">⚡ {timeline?.avgLatency ?? "1.2s avg latency"}</span>
            </div>
          </div>

          <div className="flex items-center">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 bg-slate-50 dark:bg-slate-800/80 text-xs font-medium text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={() => handleRangeChange("7d")}
                className={`px-3 py-1.5 rounded-md transition-all ${
                  timeRange === "7d"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 font-semibold shadow-xs"
                    : "hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Last 7 days
              </button>
              <button
                type="button"
                onClick={() => handleRangeChange("30d")}
                className={`px-3 py-1.5 rounded-md transition-all ${
                  timeRange === "30d"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 font-semibold shadow-xs"
                    : "hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Last 30 days
              </button>
            </div>
          </div>
        </div>

        {/* Chart View */}
        <div className="relative w-full pt-4 select-none">
          {chartLoading && (
            <div className="absolute inset-0 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-10 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
              Updating chart...
            </div>
          )}

          {chartData ? (
            <div className="w-full">
              {/* Floating Tooltip Indicator */}
              {activePoint && (
                <div
                  className="absolute pointer-events-none transition-all duration-150 z-20 flex flex-col items-center"
                  style={{
                    left: `${(activePoint.x / chartData.width) * 100}%`,
                    top: `${Math.max(10, (activePoint.y / chartData.height) * 130 - 35)}px`,
                    transform: "translateX(-50%)",
                  }}
                >
                  <div className="bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium px-3 py-1.5 rounded-lg shadow-lg whitespace-nowrap flex items-center gap-1.5 border border-slate-800 dark:border-slate-700">
                    <span className="font-semibold">{activePoint.day}:</span>
                    <span>{activePoint.count} questions</span>
                    <span className="text-emerald-400 font-normal">({activePoint.citedPct}% cited)</span>
                  </div>
                </div>
              )}

              {/* Responsive SVG */}
              <div className="w-full overflow-hidden">
                <svg
                  viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                  className="w-full h-44 sm:h-52 overflow-visible"
                >
                  <defs>
                    <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366F1" stopOpacity="0.25" />
                      <stop offset="70%" stopColor="#818CF8" stopOpacity="0.06" />
                      <stop offset="100%" stopColor="#6366F1" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal subtle guide lines */}
                  <line
                    x1="30"
                    y1={chartData.height * 0.3}
                    x2={chartData.width - 30}
                    y2={chartData.height * 0.3}
                    stroke="#E2E8F0"
                    strokeDasharray="4 4"
                    strokeWidth="0.8"
                    className="stroke-slate-200 dark:stroke-slate-800"
                  />
                  <line
                    x1="30"
                    y1={chartData.height * 0.7}
                    x2={chartData.width - 30}
                    y2={chartData.height * 0.7}
                    stroke="#E2E8F0"
                    strokeDasharray="4 4"
                    strokeWidth="0.8"
                    className="stroke-slate-200 dark:stroke-slate-800"
                  />

                  {/* Active Vertical Guideline */}
                  {activePoint && (
                    <line
                      x1={activePoint.x}
                      y1={10}
                      x2={activePoint.x}
                      y2={chartData.baseY}
                      stroke="#6366F1"
                      strokeDasharray="4 4"
                      strokeWidth="1.5"
                      strokeOpacity="0.7"
                    />
                  )}

                  {/* Area fill */}
                  <path d={chartData.areaD} fill="url(#areaGradient)" />

                  {/* Smooth curve line */}
                  <path
                    d={chartData.pathD}
                    fill="none"
                    stroke="#6366F1"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Data Point Dots & interactive hitboxes */}
                  {chartData.coords.map((pt, idx) => {
                    const isActive = activePoint?.originalIndex === pt.originalIndex;
                    return (
                      <g key={pt.date} className="cursor-pointer">
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={timeRange === "7d" ? 18 : 10}
                          fill="transparent"
                          onMouseEnter={() => setHoveredIndex(idx)}
                        />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isActive ? 5.5 : 3.5}
                          fill="#ffffff"
                          stroke="#6366F1"
                          strokeWidth={isActive ? 3 : 2}
                          className="transition-all duration-150 pointer-events-none"
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Bottom day labels and counts */}
              <div className="flex justify-between items-center px-4 pt-2 border-t border-slate-100 dark:border-slate-800 mt-2">
                {chartData.coords
                  .filter((_, i) => (timeRange === "30d" ? i % 4 === 0 || i === chartData.coords.length - 1 : true))
                  .map((pt) => {
                    const isActive = activePoint?.originalIndex === pt.originalIndex;
                    return (
                      <button
                        type="button"
                        key={pt.date}
                        onClick={() => setHoveredIndex(pt.originalIndex)}
                        className={`flex flex-col items-center text-xs transition-colors py-1 ${
                          isActive
                            ? "text-indigo-600 dark:text-indigo-400 font-semibold"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                        }`}
                      >
                        <span className="text-[11px] font-medium">{pt.day}</span>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{pt.count}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm">
              No query history recorded yet
            </div>
          )}
        </div>
      </div>

      {/* 4. Bottom 2-Column Section: Recent Conversations & (Quick Actions + Recent Uploads) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Column (approx 62% / col-span-7 or 8) */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs p-4 sm:p-6 transition-colors">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">Recent conversations</h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                Live
              </span>
            </div>
            <Link
              to="/history"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1 transition-colors"
            >
              <span>View all history</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Conversations List */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {summary?.recentConversations && summary.recentConversations.length > 0 ? (
              summary.recentConversations.map((conv) => (
                <div
                  key={conv._id}
                  onClick={() => navigate(`/chat/${conv._id}`)}
                  className="py-4.5 px-2 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 rounded-lg cursor-pointer transition-colors group flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                        {conv.title}
                      </h3>
                      <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                        {formatRelativeTime(conv.updatedAt)}
                      </span>
                    </div>

                    {conv.preview && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {conv.preview}...
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {conv.sources && conv.sources.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium border border-slate-200/60 dark:border-slate-700 max-w-xs truncate">
                          <FileText className="h-3 w-3 text-slate-500 dark:text-slate-400 shrink-0" />
                          <span className="truncate">{conv.sources[0]}</span>
                        </span>
                      )}
                      {conv.hasVerified && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[11px] font-medium">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                          Verified
                        </span>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all mt-1 shrink-0" />
                </div>
              ))
            ) : (
              <div className="py-12 text-center">
                <div className="h-10 w-10 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">No conversations yet</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Ask a question to query your indexed knowledge base with instant source citations.
                </p>
                <Link
                  to="/chat"
                  className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Start new chat
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (col-span-5 or 4) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          {/* Quick Actions */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs p-4 sm:p-6 transition-colors">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white mb-4">Quick Actions</h2>
            <div className="space-y-3">
              {/* Upload Document */}
              <Link
                to="/documents"
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/20 dark:hover:bg-indigo-950/20 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <UploadCloud className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      Upload document
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Add PDFs, DOCX, Markdown, or connect Notion
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>

              {/* Start Chat */}
              <Link
                to="/chat"
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/20 dark:hover:bg-indigo-950/20 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      Start chat
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Ask a direct question to the knowledge base
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>

              {/* Configure data connectors (Disabled / Coming soon per PRD) */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/60 dark:bg-slate-800/30 opacity-60 cursor-not-allowed">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center shrink-0">
                    <Share2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        Configure data connectors
                      </h4>
                      <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded font-normal">
                        Coming soon
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Manage Slack, Google Drive, Zendesk sync
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-300 dark:text-slate-600 shrink-0" />
              </div>
            </div>
          </div>

          {/* Recent Uploads */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs p-4 sm:p-6 transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-2">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">Recent uploads</h2>
              <Link
                to="/documents"
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1 transition-colors"
              >
                <span>Manage documents</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary?.recentUploads && summary.recentUploads.length > 0 ? (
                summary.recentUploads.map((doc) => {
                  const isPdf = doc.originalName.toLowerCase().endsWith(".pdf");
                  const isDocx = doc.originalName.toLowerCase().endsWith(".docx");
                  return (
                    <div key={doc._id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                            isPdf
                              ? "bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400"
                              : isDocx
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
                              : "bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400"
                          }`}
                        >
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {doc.originalName}
                          </h4>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {formatBytes(doc.sizeBytes)} • {formatRelativeTime(doc.createdAt)}
                          </p>
                        </div>
                      </div>

                      {/* Status pill */}
                      <div className="shrink-0 flex items-center gap-2">
                        {doc.status === "ready" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Ready
                          </span>
                        )}

                        {doc.status === "processing" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-spin" />
                            {doc.progress > 0 ? `${doc.progress}% chunked` : "Processing"}
                          </span>
                        )}

                        {doc.status === "failed" && (
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400">
                              <AlertCircle className="h-3 w-3" />
                              Encoding error
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleRetryDocument(e, doc._id)}
                              disabled={retryingId === doc._id}
                              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 disabled:opacity-50"
                            >
                              {retryingId === doc._id ? "Retrying..." : "Retry"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">No documents uploaded yet.</p>
                  <Link
                    to="/documents"
                    className="mt-2 inline-flex items-center text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"
                  >
                    Upload your first document →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
