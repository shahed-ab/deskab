import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Bot, Sparkles, Layers, MessageSquare } from "lucide-react";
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
  const [mobileListOpen, setMobileListOpen] = useState<boolean>(false);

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
      const res = await getConversationsApi(accessToken);
      setConversations(res.conversations || []);
    } catch (err) {
      console.error("Failed to load conversations:", err);
    } finally {
      setIsLoadingConversations(false);
    }
  }, [accessToken]);

  // 2. Fetch indexed documents for scope picker
  useEffect(() => {
    if (!accessToken) return;
    getDocumentsApi(accessToken, { limit: 100 })
      .then((res) => {
        setReadyDocuments(res.documents.filter((d) => d.status === "ready"));
        setTotalDocCount(res.total);
      })
      .catch((err) => console.error("Failed to load documents for chat scope:", err));
  }, [accessToken]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // 3. Load active conversation messages when conversationId changes
  useEffect(() => {
    if (!accessToken) return;

    if (!conversationId) {
      setCurrentConversation(null);
      setMessages([]);
      setSelectedCitation(null);
      return;
    }

    let isMounted = true;
    setIsLoadingMessages(true);
    setSelectedCitation(null);

    getConversationByIdApi(accessToken, conversationId)
      .then((res) => {
        if (!isMounted) return;
        setCurrentConversation(res.conversation);
        setMessages(res.messages);
        if (res.conversation.scopeDocumentIds) {
          setSelectedDocumentIds(res.conversation.scopeDocumentIds);
        }
      })
      .catch((err) => {
        console.error("Failed to load conversation details:", err);
        navigate("/chat", { replace: true });
      })
      .finally(() => {
        if (isMounted) setIsLoadingMessages(false);
      });

    return () => {
      isMounted = false;
    };
  }, [conversationId, accessToken, navigate]);

  // Auto-scroll when messages change or streaming updates
  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingText, scrollToBottom]);

  // 4. Handle streaming chat submission
  const handleSend = async () => {
    if (!input.trim() || isStreaming || !accessToken) return;

    const questionText = input.trim();
    setInput("");

    // Optimistic user message addition
    const tempUserMsg: IMessage = {
      _id: `temp-user-${Date.now()}`,
      conversationId: conversationId || "",
      userId: "",
      role: "user",
      content: questionText,
      citations: [],
      notFound: false,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setIsStreaming(true);
    setStreamingText("");

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let receivedCitations: ICitation[] = [];
    let receivedConvId = conversationId;

    try {
      await streamChatApi({
        token: accessToken,
        conversationId,
        question: questionText,
        scopeDocumentIds: selectedDocumentIds,
        signal: controller.signal,
        onMeta: ({ conversationId: newConvId }) => {
          receivedConvId = newConvId;
          if (!conversationId) {
            navigate(`/chat/${newConvId}`, { replace: true });
            loadConversations();
          }
        },
        onToken: (tok) => {
          setStreamingText((prev) => prev + tok);
        },
        onCitations: (cites) => {
          receivedCitations = cites;
        },
        onDone: ({ latencyMs, notFound }) => {
          setStreamingText((finalText) => {
            const assistantMsg: IMessage = {
              _id: `msg-${Date.now()}`,
              conversationId: receivedConvId || "",
              userId: "",
              role: "assistant",
              content: finalText,
              citations: receivedCitations,
              notFound,
              latencyMs,
              createdAt: new Date().toISOString(),
            };
            setMessages((prev) => [...prev, assistantMsg]);
            return "";
          });
          setIsStreaming(false);
          loadConversations();
        },
        onError: (err) => {
          console.error("Stream chat error:", err);
          setIsStreaming(false);
          setStreamingText("");
        },
      });
    } catch (err) {
      console.error("Failed to send chat message:", err);
      setIsStreaming(false);
      setStreamingText("");
    }
  };

  // 5. Abort streaming
  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsStreaming(false);
    }
  };

  // 6. Toggle Star
  const handleToggleStar = async (id: string, currentStarred: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!accessToken) return;
    try {
      await updateConversationApi(accessToken, id, { starred: !currentStarred });
      setConversations((prev) =>
        prev.map((c) => (c._id === id ? { ...c, starred: !currentStarred } : c))
      );
    } catch (err) {
      console.error("Failed to star conversation:", err);
    }
  };

  // 7. Delete conversation
  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!accessToken) return;
    if (!window.confirm("Are you sure you want to delete this conversation?")) return;

    try {
      await deleteConversationApi(accessToken, id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (conversationId === id) {
        navigate("/chat");
      }
    } catch (err) {
      console.error("Failed to delete conversation:", err);
    }
  };

  // 8. Thumbs up/down feedback
  const handleFeedback = async (messageId: string, feedback: "up" | "down" | null) => {
    if (!accessToken) return;
    try {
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
    <div className="flex h-full w-full overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors duration-200 relative">
      {/* 1. Left Conversation List Panel (Desktop: persistent, Mobile: drawer) */}
      <div className="hidden md:flex h-full">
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
      </div>

      {/* Mobile Conversation Drawer */}
      {mobileListOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileListOpen(false)}
          />
          <div className="relative z-50 h-full">
            <ConversationList
              conversations={conversations}
              activeConversationId={conversationId || null}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectConversation={(id) => {
                navigate(`/chat/${id}`);
                setMobileListOpen(false);
              }}
              onNewChat={() => {
                navigate("/chat");
                setMobileListOpen(false);
              }}
              onToggleStar={handleToggleStar}
              onDeleteConversation={handleDeleteConversation}
              isLoading={isLoadingConversations}
              onCloseMobile={() => setMobileListOpen(false)}
            />
          </div>
        </div>
      )}

      {/* 2. Main Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-hidden min-w-0 transition-colors">
        {/* Header bar */}
        <div className="h-14 px-4 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between flex-shrink-0 bg-white dark:bg-slate-900 transition-colors">
          <div className="flex items-center gap-2.5 truncate">
            {/* Mobile Chat List Toggle */}
            <button
              type="button"
              onClick={() => setMobileListOpen(true)}
              className="md:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              title="View conversations"
            >
              <MessageSquare className="h-4 w-4" />
            </button>

            <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Bot className="h-4 w-4" />
            </div>
            <div className="truncate">
              <h2 className="font-semibold text-slate-900 dark:text-white text-sm truncate">
                {currentConversation?.title || "New Conversation"}
              </h2>
            </div>
          </div>

          {/* Scope Indicator Badge */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium">
              <Layers className="w-3 h-3 text-indigo-500" />
              <span className="hidden sm:inline">
                {selectedDocumentIds.length > 0
                  ? `Searching ${selectedDocumentIds.length} scoped documents`
                  : `Searching all ${totalDocCount} documents`}
              </span>
              <span className="sm:hidden">
                {selectedDocumentIds.length > 0 ? `${selectedDocumentIds.length} docs` : "All docs"}
              </span>
            </div>
          </div>
        </div>

        {/* Message Thread Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {isLoadingMessages ? (
            <div className="py-20 text-center text-slate-400 dark:text-slate-500 text-xs">
              Loading message thread...
            </div>
          ) : messages.length === 0 && !isStreaming ? (
            // Welcome empty state
            <div className="h-full flex flex-col items-center justify-center max-w-lg mx-auto text-center space-y-4 py-16">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-xs">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Ask DeskAB anything about your documents
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md">
                  Every answer strictly cites numbered source passages [1], [2] from your indexed
                  knowledge base. Click citations to inspect the exact verbatim text and page.
                </p>
              </div>

              {/* Dynamic suggestion chips */}
              <div className="pt-2 flex flex-col sm:flex-row gap-2 w-full justify-center">
                {readyDocuments.length > 0 ? (
                  <>
                    <button
                      onClick={() =>
                        setInput(`Summarize the main points of ${readyDocuments[0].originalName.replace(/\.[^/.]+$/, "")}.`)
                      }
                      className="px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800 rounded-xl transition-all text-left truncate max-w-xs"
                    >
                      "Summarize {readyDocuments[0].originalName.replace(/\.[^/.]+$/, "")}"
                    </button>
                    {readyDocuments.length > 1 ? (
                      <button
                        onClick={() =>
                          setInput(`What are the key details in ${readyDocuments[1].originalName.replace(/\.[^/.]+$/, "")}?`)
                        }
                        className="px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800 rounded-xl transition-all text-left truncate max-w-xs"
                      >
                        "What are key details in {readyDocuments[1].originalName.replace(/\.[^/.]+$/, "")}?"
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          setInput(`What are the key terms in ${readyDocuments[0].originalName.replace(/\.[^/.]+$/, "")}?`)
                        }
                        className="px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800 rounded-xl transition-all text-left"
                      >
                        "What are the key terms?"
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      onClick={() =>
                        setInput("What are the key security and compliance policies?")
                      }
                      className="px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800 rounded-xl transition-all text-left"
                    >
                      "What are the key security and compliance policies?"
                    </button>
                    <button
                      onClick={() =>
                        setInput("Summarize the company overview and key milestones.")
                      }
                      className="px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800 rounded-xl transition-all text-left"
                    >
                      "Summarize the company overview and key milestones."
                    </button>
                  </>
                )}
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
