import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Bot, Sparkles, Layers } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  IConversation,
  IMessage,
  ICitation,
  getConversationsApi,
  getConversationByIdApi,
  updateConversationApi,
  deleteConversationApi,
  updateMessageFeedbackApi,
  streamChatApi,
} from "@/lib/api/chat";
import { getDocumentsApi, DocumentItem } from "@/lib/api/documents";
import { ConversationList } from "@/features/chat/ConversationList";
import { MessageItem } from "@/features/chat/MessageItem";
import { SourceInspector } from "@/features/chat/SourceInspector";
import { ChatComposer } from "@/features/chat/ChatComposer";

export const ChatPage: React.FC = () => {
  const { conversationId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const { accessToken } = useAuth();

  // Conversations state
  const [conversations, setConversations] = useState<IConversation[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isLoadingConversations, setIsLoadingConversations] = useState<boolean>(true);

  // Active chat state
  const [currentConversation, setCurrentConversation] = useState<IConversation | null>(null);
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);

  // Streaming state
  const [input, setInput] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamingText, setStreamingText] = useState<string>("");
  const abortControllerRef = useRef<AbortController | null>(null);

  // Scope state
  const [readyDocuments, setReadyDocuments] = useState<DocumentItem[]>([]);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [totalDocCount, setTotalDocCount] = useState<number>(0);

  // Source Inspector state
  const [selectedCitation, setSelectedCitation] = useState<ICitation | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // 1. Fetch conversations list
  const loadConversations = useCallback(async () => {
    if (!accessToken) return;
    try {
      setIsLoadingConversations(true);
      const res = await getConversationsApi(accessToken, { limit: 50 });
      setConversations(res.conversations);
    } catch (err) {
      console.error("Failed to load conversations:", err);
    } finally {
      setIsLoadingConversations(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // 2. Fetch ready documents for scope selector
  useEffect(() => {
    if (!accessToken) return;
    getDocumentsApi(accessToken, { limit: 100 })
      .then((res) => {
        setReadyDocuments(res.documents.filter((d) => d.status === "ready"));
        setTotalDocCount(res.total);
      })
      .catch(() => {});
  }, [accessToken]);

  // 3. Load active conversation when conversationId changes
  useEffect(() => {
    if (!accessToken) return;
    if (!conversationId) {
      setCurrentConversation(null);
      setMessages([]);
      setSelectedCitation(null);
      return;
    }

    let isCurrent = true;
    setIsLoadingMessages(true);

    getConversationByIdApi(accessToken, conversationId)
      .then((res) => {
        if (!isCurrent) return;
        setCurrentConversation(res.conversation);
        setMessages(res.messages);
        setSelectedDocumentIds(
          res.conversation.scopeDocumentIds?.map((id: any) =>
            typeof id === "string" ? id : id.toString()
          ) || []
        );
      })
      .catch((err) => {
        console.error("Failed to load conversation:", err);
      })
      .finally(() => {
        if (isCurrent) setIsLoadingMessages(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [conversationId, accessToken]);

  // Scroll to bottom on new messages
  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingText, scrollToBottom]);

  // 4. Send question & stream SSE response
  const handleSend = async () => {
    if (!input.trim() || isStreaming || !accessToken) return;

    const questionText = input.trim();
    setInput("");
    setIsStreaming(true);
    setStreamingText("");

    // Create optimistic user message
    const tempUserMsg: IMessage = {
      _id: `temp-${Date.now()}`,
      conversationId: conversationId || "",
      userId: "",
      role: "user",
      content: questionText,
      citations: [],
      notFound: false,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let targetConvId = conversationId;
    let accumulatedText = "";
    let receivedCitations: ICitation[] = [];
    let assistantMessageId = "";

    try {
      await streamChatApi({
        token: accessToken,
        conversationId,
        question: questionText,
        scopeDocumentIds:
          selectedDocumentIds.length > 0 ? selectedDocumentIds : undefined,
        signal: controller.signal,
        onMeta: (data) => {
          targetConvId = data.conversationId;
          assistantMessageId = data.messageId;
          if (!conversationId && data.conversationId) {
            // Update URL without full remount
            navigate(`/chat/${data.conversationId}`, { replace: true });
          }
        },
        onToken: (token) => {
          accumulatedText += token;
          setStreamingText(accumulatedText);
        },
        onCitations: (citations) => {
          receivedCitations = citations;
        },
        onDone: (doneData) => {
          // Finalize assistant message
          const finalAssistantMsg: IMessage = {
            _id: assistantMessageId || `assistant-${Date.now()}`,
            conversationId: targetConvId || "",
            userId: "",
            role: "assistant",
            content: accumulatedText,
            citations: receivedCitations,
            notFound: doneData.notFound,
            latencyMs: doneData.latencyMs,
            usage: doneData.usage,
            createdAt: new Date().toISOString(),
          };

          setMessages((prev) => [...prev, finalAssistantMsg]);
          setStreamingText("");
          setIsStreaming(false);

          // Refresh conversations list to update title & lastMessageAt
          loadConversations();
        },
        onError: (err) => {
          console.error("Stream error:", err);
          setIsStreaming(false);
          setStreamingText("");
        },
      });
    } catch (err: any) {
      if (err.name !== "AbortError") {
        console.error("Chat error:", err);
      }
      setIsStreaming(false);
      setStreamingText("");
    }
  };

  // 5. Stop generating
  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  // 6. Star / Unstar
  const handleToggleStar = async (
    id: string,
    currentStarred: boolean,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (!accessToken) return;
    try {
      const updated = await updateConversationApi(accessToken, id, {
        starred: !currentStarred,
      });
      setConversations((prev) =>
        prev.map((c) => (c._id === id ? { ...c, starred: updated.starred } : c))
      );
      if (currentConversation?._id === id) {
        setCurrentConversation((prev) =>
          prev ? { ...prev, starred: updated.starred } : null
        );
      }
    } catch (err) {
      console.error("Failed to toggle star:", err);
    }
  };

  // 7. Delete conversation
  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!accessToken) return;
    if (!window.confirm("Are you sure you want to delete this conversation?")) {
      return;
    }
    try {
      await deleteConversationApi(accessToken, id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (currentConversation?._id === id) {
        navigate("/chat");
      }
    } catch (err) {
      console.error("Failed to delete conversation:", err);
    }
  };

  // 8. Message Feedback (thumbs up / down)
  const handleFeedback = async (
    messageId: string,
    feedback: "up" | "down" | null
  ) => {
    if (!accessToken) return;
    try {
      // Optimistic update
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, feedback } : m))
      );
      await updateMessageFeedbackApi(accessToken, messageId, feedback);
    } catch (err) {
      console.error("Failed to save feedback:", err);
    }
  };

  // 9. Citation selection opens Source Inspector
  const handleSelectCitation = (citation: ICitation) => {
    setSelectedCitation(citation);
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-slate-50">
      {/* 1. Left Conversation List Panel */}
      <ConversationList
        conversations={conversations}
        activeConversationId={conversationId || null}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectConversation={(id) => navigate(`/chat/${id}`)}
        onNewChat={() => navigate("/chat")}
        onToggleStar={handleToggleStar}
        onDeleteConversation={handleDeleteConversation}
        isLoading={isLoadingConversations}
      />

      {/* 2. Main Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-white border-r border-slate-200 overflow-hidden min-w-0">
        {/* Header bar */}
        <div className="h-14 px-6 border-b border-slate-100 flex items-center justify-between flex-shrink-0 bg-white">
          <div className="flex items-center gap-2.5 truncate">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Bot className="h-4 w-4" />
            </div>
            <div className="truncate">
              <h2 className="font-semibold text-slate-900 text-sm truncate">
                {currentConversation?.title || "New Conversation"}
              </h2>
            </div>
          </div>

          {/* Scope Indicator Badge */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
              <Layers className="w-3 h-3 text-indigo-500" />
              <span>
                {selectedDocumentIds.length > 0
                  ? `Searching ${selectedDocumentIds.length} scoped documents`
                  : `Searching all ${totalDocCount} documents`}
              </span>
            </div>
          </div>
        </div>

        {/* Message Thread Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isLoadingMessages ? (
            <div className="py-20 text-center text-slate-400 text-xs">
              Loading message thread...
            </div>
          ) : messages.length === 0 && !isStreaming ? (
            // Welcome empty state
            <div className="h-full flex flex-col items-center justify-center max-w-lg mx-auto text-center space-y-4 py-16">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-xs">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-slate-900">
                  Ask DeskAB anything about your documents
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed max-w-md">
                  Every answer strictly cites numbered source passages [1], [2] from your indexed
                  knowledge base. Click citations to inspect the exact verbatim text and page.
                </p>
              </div>

              {/* Sample suggestion chips */}
              <div className="pt-2 flex flex-col sm:flex-row gap-2 w-full justify-center">
                <button
                  onClick={() =>
                    setInput("What are the key security and compliance policies?")
                  }
                  className="px-3.5 py-2 text-xs text-slate-600 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all text-left"
                >
                  "What are the key security and compliance policies?"
                </button>
                <button
                  onClick={() =>
                    setInput("Summarize the product roadmap and upcoming milestones.")
                  }
                  className="px-3.5 py-2 text-xs text-slate-600 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all text-left"
                >
                  "Summarize the product roadmap and upcoming milestones."
                </button>
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <MessageItem
                  key={msg._id}
                  message={msg}
                  onSelectCitation={handleSelectCitation}
                  onFeedback={handleFeedback}
                />
              ))}

              {/* Live Streaming Message */}
              {isStreaming && (
                <MessageItem
                  message={{
                    _id: "streaming",
                    conversationId: conversationId || "",
                    userId: "",
                    role: "assistant",
                    content: streamingText,
                    citations: [],
                    notFound: false,
                    createdAt: new Date().toISOString(),
                  }}
                  onSelectCitation={handleSelectCitation}
                  onFeedback={() => {}}
                  isStreaming={true}
                />
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 3. Chat Composer Input */}
        <ChatComposer
          input={input}
          onInputChange={setInput}
          onSend={handleSend}
          onStop={handleStop}
          isStreaming={isStreaming}
          totalDocumentsCount={totalDocCount}
          readyDocuments={readyDocuments}
          selectedDocumentIds={selectedDocumentIds}
          onSelectDocumentIds={setSelectedDocumentIds}
        />
      </div>

      {/* 4. Right-hand Source Inspector Panel */}
      {selectedCitation && (
        <SourceInspector
          citation={selectedCitation}
          totalSources={
            messages.find((m) =>
              m.citations?.some((c) => c.chunkId === selectedCitation.chunkId)
            )?.citations?.length || 5
          }
          token={accessToken || ""}
          onClose={() => setSelectedCitation(null)}
        />
      )}
    </div>
  );
};
