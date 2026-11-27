import React from "react";
import { Clock, Search } from "lucide-react";

export const HistoryPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Chat History</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review and search previous conversations and citations.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
        <Clock className="h-8 w-8 text-slate-400 mx-auto mb-2" />
        <h4 className="font-semibold text-slate-800">Conversation records</h4>
        <p className="text-xs text-slate-500 mt-1">History grouped by date will appear here.</p>
      </div>
    </div>
  );
};
