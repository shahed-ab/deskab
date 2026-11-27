export interface DocumentItem {
  _id: string;
  userId: string;
  workspaceId: string;
  originalName: string;
  storageKey: string;
  mimeType: string;
  ext: string;
  sizeBytes: number;
  pageCount: number;
  tag?: string;
  status: "uploading" | "processing" | "ready" | "failed";
  stage: "uploading" | "parsing" | "chunking" | "embedding" | "completed" | "error";
  progress: number;
  chunkCount: number;
  errorCode?: string;
  errorMessage?: string;
  createdAt: string;
  processedAt?: string;
}

export interface DocumentCounts {
  all: number;
  pdf: number;
  docx: number;
  markdown: number;
  failed: number;
}

export interface DocumentsResponse {
  documents: DocumentItem[];
  total: number;
  page: number;
  totalPages: number;
  counts: DocumentCounts;
}

export interface DocumentStats {
  totalDocuments: number;
  readyDocuments: number;
  processingDocuments: number;
  failedDocuments: number;
  totalChunksIndexed: number;
  storageUsedBytes: number;
  storageQuotaBytes: number;
}

export const getDocumentsApi = async (
  token: string,
  params: {
    type?: string;
    q?: string;
    sort?: string;
    page?: number;
    limit?: number;
  } = {}
): Promise<DocumentsResponse> => {
  const query = new URLSearchParams();
  if (params.type && params.type !== "all") query.set("type", params.type);
  if (params.q) query.set("q", params.q);
  if (params.sort) query.set("sort", params.sort);
  if (params.page) query.set("page", params.page.toString());
  if (params.limit) query.set("limit", params.limit.toString());

  const res = await fetch(`/api/documents?${query.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to fetch documents");
  }
  return json;
};

export const getDocumentStatsApi = async (token: string): Promise<DocumentStats> => {
  const res = await fetch("/api/documents/stats", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to fetch document stats");
  }
  return json;
};

export const uploadDocumentsApi = async (
  token: string,
  files: File[]
): Promise<{ message: string; documents: DocumentItem[] }> => {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }

  const res = await fetch("/api/documents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    body: formData,
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to upload document(s)");
  }
  return json;
};

export const retryDocumentApi = async (
  token: string,
  id: string
): Promise<{ message: string; document: DocumentItem }> => {
  const res = await fetch(`/api/documents/${id}/retry`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to retry document ingestion");
  }
  return json;
};

export const deleteDocumentApi = async (
  token: string,
  id: string
): Promise<{ message: string; id: string }> => {
  const res = await fetch(`/api/documents/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to delete document");
  }
  return json;
};

export const getDocumentFileUrl = (id: string): string => {
  return `/api/documents/${id}/file`;
};
