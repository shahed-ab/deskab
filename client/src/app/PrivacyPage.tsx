import React from "react";
import { Link } from "react-router-dom";
import { Bot, ArrowLeft, Sun, Moon, Shield, Lock, FileText, Database } from "lucide-react";
import { useTheme } from "@/lib/theme/ThemeContext";

export const PrivacyPage: React.FC = () => {
  const { actualTheme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors duration-200">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Bot className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">DeskAB</span>
          </Link>
          <span className="hidden sm:inline-block ml-3 px-2 py-0.5 text-xs font-semibold rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            Privacy Policy
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={actualTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {actualTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 flex-1">
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-4 border border-indigo-200 dark:border-indigo-800">
            <Shield className="h-3.5 w-3.5" /> Effective: November 2024 (Beta Release)
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
            Privacy Policy
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed">
            At DeskAB, transparency and data isolation are core architectural commitments. This policy describes how your documents, embeddings, and chat data are handled when using DeskAB.
          </p>
        </div>

        <div className="space-y-8 text-slate-700 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
          <section className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-lg">
              <Lock className="h-5 w-5" />
              <h2>1. Per-User Document Isolation</h2>
            </div>
            <p>
              Every document you upload, chunk extracted, and vector embedding stored is strictly tagged with your verified user identifier (<code className="text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-indigo-600 dark:text-indigo-400 font-mono">userId</code>). All database reads, vector searches, and conversation queries are automatically scoped by your account.
            </p>
            <p className="font-medium text-slate-900 dark:text-white">
              User A can never search, inspect, or retrieve any chunks or metadata belonging to User B.
            </p>
          </section>

          <section className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-lg">
              <Database className="h-5 w-5" />
              <h2>2. Document Processing & Embeddings</h2>
            </div>
            <p>
              When you upload files (PDF, DOCX, TXT, MD), text is parsed locally on our ingestion server. Text chunks are passed through embedding APIs (Google AI / Voyage AI) to generate numerical semantic vectors.
            </p>
            <p>
              We do not use your proprietary documents or internal communications to train general foundation models. Your documents are used solely for real-time semantic retrieval within your own workspace.
            </p>
          </section>

          <section className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-lg">
              <FileText className="h-5 w-5" />
              <h2>3. Data Retention & Full Deletion</h2>
            </div>
            <p>
              You maintain complete ownership of your data at all times. You can delete individual documents anytime from the Documents dashboard.
            </p>
            <p>
              Furthermore, DeskAB includes permanent account deletion via Settings. Executing account deletion wipes your user record, all uploaded files, all vector chunks, and all chat history irreversibly.
            </p>
          </section>

          <section className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">4. Cookies & Authentication</h2>
            <p>
              DeskAB uses secure HTTP-only cookies for rotating JWT refresh tokens to maintain your session securely. We do not use third-party advertising cookies or behavioral trackers.
            </p>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-xs text-slate-400 dark:text-slate-500 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors">
        <p>© 2024 DeskAB. All rights reserved.</p>
      </footer>
    </div>
  );
};
