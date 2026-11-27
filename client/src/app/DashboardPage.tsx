import React from "react";
import { Plus, RefreshCw, FileText, Database, MessageSquare, ThumbsUp } from "lucide-react";
import { Link } from "react-router-dom";

export const DashboardPage: React.FC = () => {
  return (
    <div className="space-y-8">
      {/* Top Greeting & Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Good morning, Alex 👋
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Here's what happened with your company documents and customer queries today.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            disabled
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-400 text-sm font-medium cursor-not-allowed"
          >
            <RefreshCw className="h-4 w-4" /> Sync Knowledge Base
          </button>
          <Link
            to="/chat"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" /> New chat
          </Link>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Total documents</span>
            <FileText className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-bold text-slate-900">142</div>
          <p className="text-xs text-emerald-600 mt-2 font-medium">↑ +12 this week</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Chunks indexed</span>
            <Database className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-bold text-slate-900">48,290</div>
          <p className="text-xs text-indigo-600 mt-2 font-medium">Vector embeddings ready</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Questions asked</span>
            <MessageSquare className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-bold text-slate-900">3,842</div>
          <p className="text-xs text-emerald-600 mt-2 font-medium">↑ +18.2% vs last week</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Answer satisfaction %</span>
            <ThumbsUp className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-bold text-slate-900">98.6%</div>
          <p className="text-xs text-emerald-600 mt-2 font-medium">Based on rated answers</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center py-12">
        <p className="text-slate-500 text-sm">Dashboard content and chart will load here.</p>
      </div>
    </div>
  );
};
