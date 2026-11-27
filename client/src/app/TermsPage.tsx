import React from "react";
import { Link } from "react-router-dom";
import { Bot, ArrowLeft, Sun, Moon, CheckCircle2, AlertCircle } from "lucide-react";
import { useTheme } from "@/lib/theme/ThemeContext";

export const TermsPage: React.FC = () => {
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
            Terms of Service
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
            <CheckCircle2 className="h-3.5 w-3.5" /> Effective: November 2024 (Beta Release)
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
            Terms of Service
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed">
            Please read these terms carefully before utilizing DeskAB services. By accessing or using our document intelligence platform, you agree to be bound by these conditions.
          </p>
        </div>

        <div className="space-y-8 text-slate-700 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
          <section className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">1. Service Description & Beta Period</h2>
            <p>
              DeskAB provides an AI-powered document knowledge base offering semantic search and grounded answers with page-level citations. The service is currently offered free of charge during the public beta phase.
            </p>
            <p>
              While in beta, standard per-user storage quotas (500 MB) and rate limits apply to ensure equitable system performance across all users.
            </p>
          </section>

          <section className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">2. Acceptable Use & Content Ownership</h2>
            <p>
              You represent that you have legal rights to any documents uploaded to DeskAB. You may not upload malicious code, unlawful material, or content that infringes on third-party intellectual property rights.
            </p>
            <p>
              You retain all ownership, rights, and intellectual property in your uploaded documents and generated insights.
            </p>
          </section>

          <section className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-semibold text-lg">
              <AlertCircle className="h-5 w-5" />
              <h2>3. AI Grounding & Verification Disclaimer</h2>
            </div>
            <p>
              DeskAB is engineered to minimize hallucinations by strictly bounding LLM generation to retrieved context passages and enforcing minimum similarity thresholds.
            </p>
            <p>
              However, AI-generated text should be reviewed when used for critical legal, compliance, or medical determinations. Users should always click the provided inline citations to inspect the source excerpts before acting on critical decisions.
            </p>
          </section>

          <section className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">4. Termination & Deletion</h2>
            <p>
              You may terminate your account at any time using the self-service account deletion tool in the Settings page. Upon confirmation, all your documents, vector indices, and conversation histories are permanently deleted.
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
