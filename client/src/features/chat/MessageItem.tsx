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
        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center flex-shrink-0 text-xs font-semibold mb-0.5">
          <User className="w-4 h-4 text-slate-600" />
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
    const parts = content.split(/(\[\d+\])/g);
    return parts.map((part, idx) => {
      const match = part.match(/^\[(\d+)\]$/);
      if (match) {
        const citationNum = parseInt(match[1], 10);
        const citation = message.citations?.find((c) => c.n === citationNum);
        if (citation) {
          return (
            <button
              key={idx}
              onClick={() => onSelectCitation(citation)}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.2 mx-0.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded cursor-pointer transition-colors align-baseline"
              title={`${citation.docName} (Page ${citation.page || citation.section || "1"})`}
            >
              [{citationNum}]
            </button>
          );
        }
        return (
          <span
            key={idx}
            className="inline-flex px-1 text-[11px] font-medium text-slate-400 bg-slate-100 rounded"
          >
            [{citationNum}]
          </span>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="flex justify-start gap-3 items-start max-w-3xl">
      <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
        <Bot className="w-4 h-4" />
      </div>

      <div className="flex-1 space-y-3">
        {/* Main card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs text-sm text-slate-800 space-y-3 leading-relaxed">
          {isNotFound ? (
            <div className="space-y-3">
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200/60 text-amber-900">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-medium text-xs">
                    I couldn't find this in your documents.
                  </p>
                  <p className="text-[11px] text-amber-700 leading-normal">
                    The question does not match any indexed passages with sufficient confidence.
                    Upload the relevant documentation to ask questions about it.
                  </p>
                </div>
              </div>

              <Link
                to="/documents"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium text-xs transition-colors border border-indigo-200/70"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload relevant documents</span>
              </Link>
            </div>
          ) : (
            <div className="whitespace-pre-wrap">
              {message.content ? (
                renderContentWithCitations(message.content)
              ) : isStreaming ? (
                <div className="flex items-center gap-2 text-slate-400 text-xs py-1">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse delay-150" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse delay-300" />
                  </div>
                  <span>DeskAB is searching passages and formulating an answer...</span>
                </div>
              ) : null}
            </div>
          )}

          {/* Sources row */}
          {!isNotFound && message.citations && message.citations.length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Sources ({message.citations.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {message.citations.map((c) => (
                  <button
                    key={c.n}
                    onClick={() => onSelectCitation(c)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-700 hover:text-indigo-700 text-xs transition-all cursor-pointer"
                  >
                    <span className="font-semibold text-indigo-600 text-[10px]">[{c.n}]</span>
                    <FileText className="w-3 h-3 text-slate-400" />
                    <span className="max-w-[160px] truncate text-[11px]">{c.docName}</span>
                    <span className="text-[10px] text-slate-400">
                      {c.page ? `p. ${c.page}` : c.section || "Passage"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action toolbar & latency under answer */}
        {!isStreaming && (
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 text-[11px] hover:text-slate-700 transition-colors p-1 rounded hover:bg-slate-100"
                title="Copy answer"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-600 font-medium">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <span className="text-slate-200">|</span>

              {/* Feedback Thumbs Up / Down */}
              <button
                onClick={() =>
                  onFeedback(
                    message._id,
                    message.feedback === "up" ? null : "up"
                  )
                }
                className={cn(
                  "p-1 rounded hover:bg-slate-100 transition-colors",
                  message.feedback === "up"
                    ? "text-indigo-600 bg-indigo-50"
                    : "hover:text-slate-700"
                )}
                title="Helpful answer"
              >
                <ThumbsUp className="w-3 h-3" />
              </button>

              <button
                onClick={() =>
                  onFeedback(
                    message._id,
                    message.feedback === "down" ? null : "down"
                  )
                }
                className={cn(
                  "p-1 rounded hover:bg-slate-100 transition-colors",
                  message.feedback === "down"
                    ? "text-rose-600 bg-rose-50"
                    : "hover:text-slate-700"
                )}
                title="Unhelpful answer"
              >
                <ThumbsDown className="w-3 h-3" />
              </button>
            </div>

            {/* Measured Latency */}
            {message.latencyMs ? (
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <Zap className="w-3 h-3 text-amber-500" />
                <span>{(message.latencyMs / 1000).toFixed(1)}s</span>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
