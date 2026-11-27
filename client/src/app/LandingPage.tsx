import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bot, Shield, Zap, Search } from "lucide-react";

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between">
      {/* Navbar */}
      <header className="flex items-center justify-between px-8 py-5 bg-white border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Bot className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">DeskAB</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            Log in
          </Link>
          <Link
            to="/dashboard"
            className="text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Get started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-4xl mx-auto px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-6 border border-indigo-200">
          <Zap className="h-3.5 w-3.5 text-indigo-600" /> AI Document Knowledge Base
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 mb-6">
          Instant answers from your company documents with verifiable citations
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-10">
          Upload contracts, SOPs, and manuals. Ask questions in natural language and receive
          grounded answers backed by direct page citations.
        </p>

        <div className="flex items-center justify-center gap-4">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-base shadow-sm transition-colors"
          >
            Open Dashboard <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white hover:bg-slate-50 text-slate-700 font-medium text-base border border-slate-200 transition-colors"
          >
            Go to App
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <Search className="h-6 w-6 text-indigo-600 mb-3" />
            <h3 className="font-semibold text-slate-900 mb-1">Vector Search</h3>
            <p className="text-sm text-slate-500">
              Semantic retrieval finds exact passages across multiple documents in milliseconds.
            </p>
          </div>
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <Zap className="h-6 w-6 text-indigo-600 mb-3" />
            <h3 className="font-semibold text-slate-900 mb-1">Exact Citations</h3>
            <p className="text-sm text-slate-500">
              Every response links directly to the page and passage so you can inspect the source.
            </p>
          </div>
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <Shield className="h-6 w-6 text-indigo-600 mb-3" />
            <h3 className="font-semibold text-slate-900 mb-1">Per-User Isolation</h3>
            <p className="text-sm text-slate-500">
              Your documents, embeddings, and chat history are strictly isolated to your account.
            </p>
          </div>
        </div>
      </main>

      <footer className="text-center py-6 text-xs text-slate-400 border-t border-slate-200 bg-white">
        © 2024 DeskAB. All rights reserved.
      </footer>
    </div>
  );
};
