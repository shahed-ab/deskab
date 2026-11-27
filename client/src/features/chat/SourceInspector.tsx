import React, { useEffect, useState } from "react";
import {
  X,
  FileText,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Layers,
  BookOpen,
} from "lucide-react";
import { ICitation, IChunkPassage, getChunkPassageApi } from "@/lib/api/chat";

interface SourceInspectorProps {
  citation: ICitation | null;
  totalSources: number;
  token: string;
  onClose: () => void;
}

export const SourceInspector: React.FC<SourceInspectorProps> = ({
  citation,
  totalSources,
  token,
  onClose,
}) => {
  const [passageData, setPassageData] = useState<IChunkPassage | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  useEffect(() => {
    if (!citation || !token) {
      setPassageData(null);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    getChunkPassageApi(token, citation.chunkId)
      .then((data) => {
        if (isMounted) setPassageData(data);
      })
      .catch((err) => {
        console.error("Failed to load chunk passage:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [citation, token]);

  if (!citation) return null;

  const scorePct = Math.round(citation.score * 100);
  const docType =
    passageData?.document?.ext?.toUpperCase() ||
    (citation.docName.endsWith(".pdf")
      ? "PDF"
      : citation.docName.endsWith(".docx")
        ? "DOCX"
        : citation.docName.endsWith(".md")
          ? "MARKDOWN"
          : "TXT");

  const pageOrSec = citation.page
    ? `Page ${citation.page}`
    : citation.section
      ? `Section ${citation.section}`
      : "Full Document";

  const handleCopyLink = () => {
    const textToCopy = `[Source ${citation.n}] ${citation.docName} (${pageOrSec}) - "${citation.snippet}"`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleJumpToPage = () => {
    const url = `/api/documents/${citation.documentId}/file#page=${citation.page || 1}`;
    window.open(url, "_blank");
  };

  return (
    <aside className="w-96 flex-shrink-0 flex flex-col h-full bg-white border-l border-slate-200 shadow-lg animate-in slide-in-from-right duration-200 z-20">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-600" />
          <h3 className="font-semibold text-slate-900 text-sm">Source Inspector</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          title="Close inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Document summary card */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex-shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-semibold text-slate-900 truncate" title={citation.docName}>
                {citation.docName}
              </h4>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-200/70 text-slate-700">
                  {docType}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">{pageOrSec}</span>
              </div>
            </div>
          </div>

          {/* Metadata badges row */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 text-xs">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-slate-500 text-[11px]">Score:</span>
              <span className="font-semibold text-slate-800 text-[11px]">{scorePct}% match</span>
            </div>
            <div className="flex items-center gap-1.5 justify-end">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              <span className="text-slate-500 text-[11px]">Rank:</span>
              <span className="font-semibold text-slate-800 text-[11px]">
                {citation.rank} of {totalSources || 5}
              </span>
            </div>
          </div>
        </div>

        {/* Matched Passage & Context */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800 tracking-wide uppercase">
              Matched Passage
            </span>
            <span className="text-[10px] text-slate-400">Verbatim citation excerpt</span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            {/* Surrounding Context Before (grey context) */}
            {passageData?.contextBefore && (
              <div className="text-[11px] text-slate-400 italic line-clamp-3 select-none">
                ... {passageData.contextBefore}
              </div>
            )}

            {/* Highlighted matched text */}
            <div className="p-3.5 rounded-lg bg-amber-50/80 border border-amber-200/70 text-xs leading-relaxed text-slate-900 font-normal">
              {isLoading && !passageData ? (
                <div className="py-2 text-slate-400 text-xs text-center">Loading passage text...</div>
              ) : (
                passageData?.chunk?.text || citation.snippet
              )}
            </div>

            {/* Surrounding Context After (grey context) */}
            {passageData?.contextAfter && (
              <div className="text-[11px] text-slate-400 italic line-clamp-3 select-none">
                {passageData.contextAfter} ...
              </div>
            )}
          </div>
        </div>

        {/* Actions buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleJumpToPage}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs shadow-xs transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Jump to {pageOrSec}</span>
          </button>

          <button
            onClick={handleCopyLink}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs transition-colors"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-600">Copied reference!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Copy citation reference</span>
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};
