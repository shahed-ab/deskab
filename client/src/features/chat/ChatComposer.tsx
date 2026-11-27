import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Square,
  FileText,
  Check,
  ChevronDown,
  Layers,
  X,
} from "lucide-react";
import { DocumentItem } from "@/lib/api/documents";
import { cn } from "@/lib/utils";

interface ChatComposerProps {
  input: string;
  onInputChange: (val: string) => void;
  onSend: () => void;
  onStop: () => void;
  isStreaming: boolean;
  totalDocumentsCount: number;
  readyDocuments: DocumentItem[];
  selectedDocumentIds: string[];
  onSelectDocumentIds: (ids: string[]) => void;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  input,
  onInputChange,
  onSend,
  onStop,
  isStreaming,
  totalDocumentsCount,
  readyDocuments,
  selectedDocumentIds,
  onSelectDocumentIds,
}) => {
  const [showScopePicker, setShowScopePicker] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  // Close scope picker on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowScopePicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && input.trim()) {
        onSend();
      }
    }
  };

  const toggleDocumentScope = (docId: string) => {
    if (selectedDocumentIds.includes(docId)) {
      onSelectDocumentIds(selectedDocumentIds.filter((id) => id !== docId));
    } else {
      onSelectDocumentIds([...selectedDocumentIds, docId]);
    }
  };

  const isAllDocs = selectedDocumentIds.length === 0;

  return (
    <div className="relative border-t border-slate-100 bg-white p-4 space-y-2">
      {/* Scope picker dropdown */}
      {showScopePicker && (
        <div
          ref={pickerRef}
          className="absolute bottom-full left-4 mb-2 w-80 bg-white rounded-xl border border-slate-200 shadow-xl p-3 z-30 space-y-2.5 animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              <span>Scope Knowledge Base</span>
            </div>
            <button
              onClick={() => setShowScopePicker(false)}
              className="p-1 rounded text-slate-400 hover:text-slate-600"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => onSelectDocumentIds([])}
              className={cn(
                "w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors",
                isAllDocs
                  ? "bg-indigo-50 text-indigo-700 font-semibold"
                  : "hover:bg-slate-50 text-slate-700"
              )}
            >
              <span>Search all documents ({totalDocumentsCount})</span>
              {isAllDocs && <Check className="w-3.5 h-3.5 text-indigo-600" />}
            </button>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-0.5 border-t border-slate-100 pt-2">
            <div className="text-[10px] uppercase font-semibold text-slate-400 px-2 py-0.5">
              Specific Documents ({readyDocuments.length})
            </div>
            {readyDocuments.length === 0 ? (
              <div className="px-2 py-3 text-center text-xs text-slate-400">
                No indexed documents ready
              </div>
            ) : (
              readyDocuments.map((doc) => {
                const isSelected = selectedDocumentIds.includes(doc._id);
                return (
                  <button
                    key={doc._id}
                    onClick={() => toggleDocumentScope(doc._id)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left",
                      isSelected
                        ? "bg-indigo-50 text-indigo-700 font-medium"
                        : "hover:bg-slate-50 text-slate-700"
                    )}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <FileText className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{doc.originalName}</span>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Main input container */}
      <div className="relative border border-slate-200 rounded-2xl bg-slate-50/70 focus-within:bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 transition-all shadow-xs">
        <textarea
          ref={textareaRef}
          rows={1}
          disabled={isStreaming}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isStreaming
              ? "Generating cited answer..."
              : "Ask a question about your documents... (Shift+Enter for new line)"
          }
          className="w-full bg-transparent px-4 pt-3 pb-10 text-sm text-slate-900 placeholder-slate-400 focus:outline-none resize-none leading-relaxed"
        />

        {/* Footer inside composer */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between pointer-events-none">
          {/* Scope Chip */}
          <button
            type="button"
            onClick={() => setShowScopePicker(!showScopePicker)}
            className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-indigo-300 text-slate-600 hover:text-indigo-600 text-xs font-medium shadow-2xs transition-colors"
          >
            <Layers className="w-3 h-3 text-indigo-600" />
            <span>
              {isAllDocs
                ? `Searching all ${totalDocumentsCount} documents`
                : `Scoped to ${selectedDocumentIds.length} document${selectedDocumentIds.length > 1 ? "s" : ""}`}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {/* Action buttons: Send / Stop */}
          <div className="pointer-events-auto flex items-center gap-2">
            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium shadow-xs transition-colors"
              >
                <Square className="w-3 h-3 fill-white" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSend}
                disabled={!input.trim()}
                className={cn(
                  "p-2 rounded-xl transition-all shadow-xs flex items-center justify-center",
                  input.trim()
                    ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                )}
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
