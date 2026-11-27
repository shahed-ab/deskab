import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  User,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  FileText,
  AlertCircle,
  UploadCloud,
  Zap,
} from "lucide-react";
import { IMessage, ICitation } from "@/lib/api/chat";
import { cn } from "@/lib/utils";

interface MessageItemProps {
  message: IMessage;
  onSelectCitation: (citation: ICitation) => void;
  onFeedback: (messageId: string, feedback: "up" | "down" | null) => void;
  isStreaming?: boolean;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  onSelectCitation,
  onFeedback,
  isStreaming = false,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const isUser = message.role === "user";

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUser) {
    return (
      <div className="flex justify-end gap-3 items-end">
        <div className="max-w-xl rounded-2xl px-4 py-3 bg-indigo-600 text-white text-sm leading-relaxed shadow-sm">
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>
        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center flex-shrink-0 text-xs font-semibold mb-0.5">
          <User className="w-4 h-4 text-slate-600 dark:text-slate-300" />
        </div>
      </div>
    );
  }

  // Assistant message rendering
  const isNotFound =
    message.notFound ||
    message.content.trim().toLowerCase() ===
      "i couldn't find this in your documents.".toLowerCase();

  // Helper to render text with inline citation chips [1], [2]
  const renderContentWithCitations = (content: string) => {
    if (!message.citations || message.citations.length === 0) {
      return <p className="whitespace-pre-wrap leading-relaxed">{content}</p>;
    }

    // Split text by bracketed numbers like [1] or [1, 2]
    const parts = content.split(/(\[\d+(?:,\s*\d+)*\])/g);

    return (
      <div className="whitespace-pre-wrap leading-relaxed space-y-2">
        {parts.map((part, idx) => {
          const match = part.match(/^\[(.*)\]$/);
          if (match) {
            const numbers = match[1]
              .split(",")
              .map((s) => parseInt(s.trim(), 10))
              .filter((n) => !isNaN(n));

            return (
              <span key={idx} className="inline-flex items-center gap-1 mx-0.5 align-baseline">
                {numbers.map((n) => {
                  const citation = message.citations.find((c) => c.n === n);
                  if (!citation) return null;

                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onSelectCitation(citation)}
                      title={`Source [${n}]: ${citation.docName} (Page ${citation.page || 1})`}
                      className="inline-flex items-center justify-center h-4.5 px-1.5 rounded bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200/80 dark:border-indigo-800 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer transition-colors shadow-2xs hover:scale-105 active:scale-95"
                    >
                      [{n}]
                    </button>
                  );
                })}
              </span>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </div>
    );
  };

  return (
    <div className="flex gap-3 items-start group">
      {/* Bot Avatar */}
      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 text-xs shadow-xs mt-1">
        <Bot className="w-4 h-4" />
      </div>

      {/* Message Card */}
      <div className="flex-1 max-w-3xl space-y-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs text-sm text-slate-800 dark:text-slate-100 transition-colors">
          {/* Out-of-Scope Not-Found Empty State */}
          {isNotFound ? (
            <div className="space-y-4 py-2">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-white">
                    I couldn't find this in your documents.
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    DeskAB is strictly configured to answer questions solely using your indexed
                    enterprise knowledge base and will not hallucinate unverified information.
                  </p>
                </div>
              </div>

              {/* Upload CTA Card */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-xl">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Need an answer to this question?
                  </span>
                </div>
                <Link
                  to="/documents"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors shadow-xs"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Upload document</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {renderContentWithCitations(message.content)}
              {isStreaming && (
                <span className="inline-block w-1.5 h-4 ml-1 bg-indigo-600 animate-pulse align-middle" />
              )}
            </>
          )}

          {/* Citations Footer Chips List */}
          {message.citations && message.citations.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                Referenced Sources ({message.citations.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {message.citations.map((cite) => (
                  <button
                    key={cite.n}
                    type="button"
                    onClick={() => onSelectCitation(cite)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800 text-xs text-slate-700 dark:text-slate-300 transition-all text-left group/chip"
                  >
                    <span className="flex items-center justify-center w-4 h-4 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                      {cite.n}
                    </span>
                    <span className="font-medium truncate max-w-xs">{cite.docName}</span>
                    {cite.page && (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">p.{cite.page}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Message Actions Bar (Copy, Feedback, Latency) */}
        {!isStreaming && (
          <div className="flex items-center justify-between px-2 text-xs text-slate-400 dark:text-slate-500">
            <div className="flex items-center gap-1">
              {/* Copy */}
              <button
                type="button"
                onClick={handleCopy}
                className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                title="Copy response"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Thumbs Up */}
              <button
                type="button"
                onClick={() =>
                  onFeedback(message._id, message.feedback === "up" ? null : "up")
                }
                className={cn(
                  "p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors",
                  message.feedback === "up"
                    ? "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50"
                    : "hover:text-slate-600 dark:hover:text-slate-300"
                )}
                title="Helpful"
              >
                <ThumbsUp className="w-3.5 h-3.5" />
              </button>

              {/* Thumbs Down */}
              <button
                type="button"
                onClick={() =>
                  onFeedback(message._id, message.feedback === "down" ? null : "down")
                }
                className={cn(
                  "p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors",
                  message.feedback === "down"
                    ? "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50"
                    : "hover:text-slate-600 dark:hover:text-slate-300"
                )}
                title="Not helpful"
              >
                <ThumbsDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Latency and Model Info */}
            <div className="flex items-center gap-3 text-[11px]">
              {message.latencyMs && (
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-500" />
                  {(message.latencyMs / 1000).toFixed(2)}s
                </span>
              )}
              {message.model && (
                <span className="capitalize">{message.model.split("-")[0]}</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
