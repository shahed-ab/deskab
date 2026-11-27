import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bot, Shield, Zap, Search, Sun, Moon } from "lucide-react";
import { useTheme } from "@/lib/theme/ThemeContext";

export const LandingPage: React.FC = () => {
  const { actualTheme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors duration-200">
      {/* Navbar */}
      <header className="flex items-center justify-between px-4 sm:px-8 py-4 sm:py-5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Bot className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">DeskAB</span>
        </div>
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={actualTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {actualTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link to="/dashboard" className="text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
            Log in
          </Link>
          <Link
            to="/dashboard"
            className="text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-3 sm:px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            Get started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-6 border border-indigo-200 dark:border-indigo-800">
          <Zap className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" /> AI Document Knowledge Base
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-6 leading-tight">
          Instant answers from your company documents with verifiable citations
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed">
          Upload contracts, SOPs, and manuals. Ask questions in natural language and receive
          grounded answers backed by direct page citations.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-xs sm:max-w-none mx-auto">
          <Link
            to="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-base shadow-sm transition-colors"
          >
            Open Dashboard <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-base border border-slate-200 dark:border-slate-800 transition-colors shadow-sm"
          >
            Go to App
          </Link>
        </div>

        <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 text-left">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
            <Search className="h-6 w-6 text-indigo-600 dark:text-indigo-400 mb-3" />
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Vector Search</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Semantic retrieval finds exact passages across multiple documents in milliseconds.
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
            <Zap className="h-6 w-6 text-indigo-600 dark:text-indigo-400 mb-3" />
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Exact Citations</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Every response links directly to the page and passage so you can inspect the source.
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
            <Shield className="h-6 w-6 text-indigo-600 dark:text-indigo-400 mb-3" />
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Per-User Isolation</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your documents, embeddings, and chat history are strictly isolated to your account.
            </p>
          </div>
        </div>
      </main>

      <footer className="text-center py-6 text-xs text-slate-400 dark:text-slate-500 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors">
        © 2024 DeskAB. All rights reserved.
      </footer>
    </div>
  );
};
