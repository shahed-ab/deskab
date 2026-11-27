export interface ICitation {
  n: number;
  chunkId: string;
  documentId: string;
  docName: string;
  page?: number;
  section?: string;
  score: number;
  rank: number;
  snippet: string;
}

export interface IMessage {
  _id: string;
  conversationId: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  citations: ICitation[];
  notFound: boolean;
  model?: string;
  firstTokenMs?: number;
  latencyMs?: number;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
  feedback?: "up" | "down" | null;
  createdAt: string;
}

export interface IConversation {
  _id: string;
  userId: string;
  workspaceId?: string;
  title: string;
  starred: boolean;
  messageCount: number;
  lastMessageAt: string;
  scopeDocumentIds: string[];
  referencedDocumentIds: string[];
  firstQuestion?: string;
  citations?: { docName: string; page?: number; section?: string }[];
  hasCitations?: boolean;
  isResolved?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IConversationStats {
  totalConversations: number;
  conversationsThisWeek: number;
  starredCount: number;
  uniqueSourcesReferenced: number;
  totalDocs: number;
  helpfulCount: number;
  totalAssistantCount: number;
}

export interface IChunkPassage {
  chunk: {
    _id: string;
    index: number;
    text: string;
    page?: number;
    section?: string;
    tokenCount: number;
    createdAt: string;
  };
  document: {
    _id: string;
    originalName: string;
    mimeType: string;
    ext: string;
    sizeBytes: number;
    pageCount: number;
  } | null;
  contextBefore: string | null;
  contextAfter: string | null;
}

export interface StreamChatParams {
  token: string;
  conversationId?: string;
  question: string;
  scopeDocumentIds?: string[];
  signal?: AbortSignal;
  onMeta?: (data: { conversationId: string; messageId: string }) => void;
  onToken?: (token: string) => void;
  onCitations?: (citations: ICitation[]) => void;
  onDone?: (data: {
    latencyMs: number;
    usage: { inputTokens: number; outputTokens: number };
    notFound: boolean;
  }) => void;
  onError?: (err: Error) => void;
}

/**
 * Streams chat answer over SSE connection
 */
export async function streamChatApi({
  token,
  conversationId,
  question,
  scopeDocumentIds,
  signal,
  onMeta,
  onToken,
  onCitations,
  onDone,
  onError,
}: StreamChatParams): Promise<void> {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        conversationId,
        question,
        scopeDocumentIds,
      }),
      signal,
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `HTTP error ${res.status}`);
    }

    if (!res.body) {
      throw new Error("ReadableStream not supported by browser or empty body");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() || "";

      for (const block of lines) {
        if (!block.trim()) continue;

        let eventType = "message";
        let dataStr = "";

        const subLines = block.split("\n");
        for (const line of subLines) {
          if (line.startsWith("event: ")) {
            eventType = line.replace("event: ", "").trim();
          } else if (line.startsWith("data: ")) {
            dataStr = line.replace("data: ", "").trim();
          }
        }

        if (!dataStr) continue;

        try {
          const parsed = JSON.parse(dataStr);
          if (eventType === "meta") {
            onMeta?.(parsed);
          } else if (eventType === "token") {
            onToken?.(parsed.token);
          } else if (eventType === "citations") {
            onCitations?.(parsed);
          } else if (eventType === "done") {
            onDone?.(parsed);
          } else if (eventType === "error") {
            throw new Error(parsed.message || "Streaming error");
          }
        } catch (e: any) {
          if (eventType === "error") throw e;
          // Ignore JSON parse errors for incomplete chunks
        }
      }
    }
  } catch (err: any) {
    if (signal?.aborted) {
      return;
    }
    onError?.(err instanceof Error ? err : new Error(String(err)));
    throw err;
  }
}

/**
 * GET /api/conversations
 */
export async function getConversationsApi(
  token: string,
  params: {
    q?: string;
    starred?: boolean;
    documentId?: string;
    dateRange?: "all" | "today" | "7d" | "30d";
    from?: string;
    to?: string;
    sort?: "newest" | "oldest" | "most_messages";
    page?: number;
    limit?: number;
  } = {}
): Promise<{
  conversations: IConversation[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.starred !== undefined) query.set("starred", String(params.starred));
  if (params.documentId && params.documentId !== "all") query.set("documentId", params.documentId);
  if (params.dateRange && params.dateRange !== "all") query.set("dateRange", params.dateRange);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  if (params.sort) query.set("sort", params.sort);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const res = await fetch(`/api/conversations?${query.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to fetch conversations");
  }
  return json;
}

/**
 * GET /api/conversations/stats
 */
export async function getConversationStatsApi(
  token: string
): Promise<IConversationStats> {
  const res = await fetch("/api/conversations/stats", {
    headers: { Authorization: `Bearer ${token}` },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to fetch conversation stats");
  }
  return json;
}

/**
 * GET /api/conversations/:id
 */
export async function getConversationByIdApi(
  token: string,
  id: string
): Promise<{ conversation: IConversation; messages: IMessage[] }> {
  const res = await fetch(`/api/conversations/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to fetch conversation");
  }
  return json;
}

/**
 * PATCH /api/conversations/:id
 */
export async function updateConversationApi(
  token: string,
  id: string,
  data: { title?: string; starred?: boolean }
): Promise<IConversation> {
  const res = await fetch(`/api/conversations/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to update conversation");
  }
  return json;
}

/**
 * DELETE /api/conversations/:id
 */
export async function deleteConversationApi(
  token: string,
  id: string
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`/api/conversations/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to delete conversation");
  }
  return json;
}

/**
 * POST /api/messages/:id/feedback
 */
export async function updateMessageFeedbackApi(
  token: string,
  messageId: string,
  feedback: "up" | "down" | null
): Promise<IMessage> {
  const res = await fetch(`/api/messages/${messageId}/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ feedback }),
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to update feedback");
  }
  return json;
}

/**
 * GET /api/chunks/:id
 */
export async function getChunkPassageApi(
  token: string,
  chunkId: string
): Promise<IChunkPassage> {
  const res = await fetch(`/api/chunks/${chunkId}`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to fetch chunk passage");
  }
  return json;
}
