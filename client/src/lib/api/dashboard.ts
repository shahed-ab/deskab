export interface StatMetric {
  value: number | string;
  trend: string;
  changeThisWeek?: number;
  trendPct?: number;
  citedAccuracyPct?: number;
}

export interface DashboardStats {
  totalDocuments: StatMetric;
  chunksIndexed: StatMetric;
  questionsAsked: StatMetric;
  answerSatisfaction: StatMetric;
}

export interface RecentConversationItem {
  _id: string;
  title: string;
  updatedAt: string;
  preview: string;
  sources: string[];
  hasVerified: boolean;
  isPinned: boolean;
}

export interface RecentUploadItem {
  _id: string;
  originalName: string;
  mimeType: string;
  ext: string;
  sizeBytes: number;
  status: "uploading" | "processing" | "ready" | "failed";
  stage: string;
  progress: number;
  chunkCount: number;
  errorMessage?: string;
  createdAt: string;
}

export interface DashboardSummaryResponse {
  stats: DashboardStats;
  recentConversations: RecentConversationItem[];
  recentUploads: RecentUploadItem[];
}

export interface QuestionTimelinePoint {
  date: string;
  day: string;
  count: number;
  citedPct: number;
}

export interface QuestionsOverTimeResponse {
  range: string;
  totalQueries: number;
  avgLatency: string;
  data: QuestionTimelinePoint[];
}

export const getDashboardSummaryApi = async (
  token: string
): Promise<DashboardSummaryResponse> => {
  const res = await fetch("/api/dashboard/summary", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to load dashboard summary");
  }

  return res.json();
};

export const getQuestionsOverTimeApi = async (
  token: string,
  range: "7d" | "30d" = "7d"
): Promise<QuestionsOverTimeResponse> => {
  const res = await fetch(`/api/dashboard/questions?range=${range}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to load questions timeline");
  }

  return res.json();
};
