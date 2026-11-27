import React from "react";
import { useParams } from "react-router-dom";
import { Send, Bot, Paperclip } from "lucide-react";

export const ChatPage: React.FC = () => {
  const { conversationId } = useParams<{ conversationId?: string }>();

  return (
    <div className="flex h-full gap-6">
      {/* Messages area */}
      <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-indigo-600" />
            <span className="font-semibold text-slate-900 text-sm">
              {conversationId ? `Conversation: ${conversationId}` : "New Conversation"}
            </span>
          </div>
          <span className="text-xs text-slate-400">Searching all 142 documents</span>
        </div>

        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-600 max-w-xl">
            Ask any question about your uploaded documents. Answers will cite specific source
            passages and page numbers.
          </div>
        </div>

        {/* Input composer */}
        <div className="p-4 border-t border-slate-100 bg-white">
          <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-2 bg-slate-50">
            <button className="text-slate-400 hover:text-slate-600 p-1">
              <Paperclip className="h-4 w-4" />
            </button>
            <input
              type="text"
              placeholder="Ask a question about your documents..."
              className="flex-1 bg-transparent text-sm focus:outline-none text-slate-900 placeholder-slate-400"
            />
            <button className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors">
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Source Inspector Panel */}
      <aside className="w-80 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hidden lg:block">
        <h3 className="font-semibold text-slate-900 text-sm mb-2">Source Inspector</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          Click any citation chip [1] in an answer to view the extracted chunk, page reference, and
          similarity rank.
        </p>
      </aside>
    </div>
  );
};
