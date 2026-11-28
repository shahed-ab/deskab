import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bot,
  ArrowRight,
  Sun,
  Moon,
  Sparkles,
  Play,
  Check,
  FileText,
  FileCheck2,
  Search,
  Zap,
  Lock,
  ExternalLink,
  Copy,
  Share2,
  Eye,
  CheckCircle2,
  X,
  Sliders,
  CreditCard,
  Crown,
  Loader2,
} from "lucide-react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { useAuth } from "@/lib/auth/AuthContext";
import { createCheckoutSessionApi } from "@/lib/api/payment";

export const LandingPage: React.FC = () => {
  const { actualTheme, toggleTheme } = useTheme();
  const { user, accessToken } = useAuth();
  const navigate = useNavigate();

  const [showDemoModal, setShowDemoModal] = useState<boolean>(false);
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);
  const [activeCitation, setActiveCitation] = useState<number | null>(null);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [checkoutLoading, setCheckoutLoading] = useState<boolean>(false);

  const handleUpgrade = async (plan: "pro" | "enterprise") => {
    if (plan === "enterprise") {
      window.location.href = "mailto:sales@deskab.ai?subject=DeskAB%20Enterprise%20Inquiry";
      return;
    }

    if (!user || !accessToken) {
      navigate("/dashboard");
      return;
    }

    try {
      setCheckoutLoading(true);
      const { url } = await createCheckoutSessionApi(accessToken, plan, billingCycle);
      if (url) {
        window.location.href = url;
      }
    } catch (err) {
      console.error("Checkout error:", err);
      alert("Failed to initiate Stripe checkout. Please ensure you are logged in.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleCopySample = () => {
    navigator.clipboard.writeText(
      "Enterprise customers on annual agreements can request a prorated refund within the first 30 days of contract execution, minus standard processing fees [1]."
    );
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors duration-200">
      {/* Sticky Header / Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 py-3.5 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20 group-hover:bg-indigo-700 transition-colors">
              <Bot className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              DeskAB
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#features"
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              How it works
            </a>
            <a
              href="#pricing"
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              Pricing
            </a>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={actualTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label="Toggle theme"
            >
              {actualTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Dashboard
                </Link>
                <Link
                  to="/dashboard"
                  className="text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl transition-all shadow-sm hover:shadow-indigo-500/20 active:scale-[0.98]"
                >
                  Open App
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/auth"
                  className="text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl transition-all shadow-sm hover:shadow-indigo-500/20 active:scale-[0.98]"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24">
        {/* Subtle background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[360px] bg-indigo-500/10 dark:bg-indigo-500/5 blur-3xl pointer-events-none rounded-full" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative z-10">
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs sm:text-sm font-medium mb-8 border border-indigo-200 dark:border-indigo-800/80 shadow-xs backdrop-blur-xs">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Introducing DeskAB 2.0 • AI-Powered Document Intelligence</span>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-6 leading-[1.12]">
            Answers from your own documents, with sources
          </h1>

          {/* Subheading */}
          <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto mb-10 leading-relaxed font-normal">
            Turn company manuals, SOPs, and knowledge bases into an instant, trustworthy support
            desk. Every answer is grounded with clickable page-level citations.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-md sm:max-w-none mx-auto mb-8">
            <Link
              to={user ? "/dashboard" : "/auth"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-base shadow-md shadow-indigo-600/25 transition-all hover:-translate-y-0.5 active:translate-y-0"
            >
              Get started free <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              onClick={() => setShowDemoModal(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-base border border-slate-300 dark:border-slate-700 shadow-xs transition-colors"
            >
              <Play className="h-4 w-4 text-indigo-600 dark:text-indigo-400 fill-indigo-600 dark:fill-indigo-400" />
              Watch 2-min demo
            </button>
          </div>

          {/* Trust & Honest Guarantees */}
          <div className="flex flex-wrap items-center justify-center gap-y-2 gap-x-6 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-500" />
              <span>No credit card required</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-500" />
              <span>500 MB free storage</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-500" />
              <span>Free during public beta</span>
            </div>
          </div>
        </div>

        {/* Product Mockup Preview */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-14 sm:mt-18">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            {/* Mockup Browser Top Bar */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-rose-500" />
                <div className="w-3 h-3 rounded-full bg-amber-500" />
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
              </div>
              <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-white dark:bg-slate-900 text-xs font-mono text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shadow-2xs">
                <Lock className="h-3 w-3 text-emerald-500" />
                <span>app.deskab.ai/workspace/enterprise-support</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-medium">
                  1,420 Chunks Indexed
                </span>
                <Sliders className="h-4 w-4 text-slate-400" />
              </div>
            </div>

            {/* Mockup Split Interface */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
              {/* Left Mockup Sidebar */}
              <div className="md:col-span-4 bg-slate-50 dark:bg-slate-900/60 p-4 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3 text-xs font-bold tracking-wider text-slate-400 uppercase">
                    <span>Active Repository</span>
                    <span className="text-indigo-600 dark:text-indigo-400 cursor-pointer">+</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 text-xs font-medium text-slate-800 dark:text-slate-200">
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
                        <span className="truncate">Refund_Policy_v3.pdf</span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-mono">
                        v3.2
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                        <span className="truncate">API_Reference_2025.docx</span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                        Ready
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                        <span className="truncate">Master_Services_2024.pdf</span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        128 pgs
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="h-4 w-4 text-indigo-500 shrink-0" />
                        <span className="truncate">Security_Whitepaper.pdf</span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        PDF
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Atlas Vector Search
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Active</span>
                </div>
              </div>

              {/* Right Mockup Chat Area */}
              <div className="md:col-span-8 p-4 sm:p-6 flex flex-col justify-between space-y-4">
                {/* Messages Container */}
                <div className="space-y-4 text-sm">
                  {/* User Bubble */}
                  <div className="flex justify-end items-start gap-2.5">
                    <div className="bg-indigo-600 text-white px-4 py-2.5 rounded-2xl rounded-tr-xs max-w-lg shadow-sm">
                      <p className="font-normal text-sm sm:text-base leading-snug">
                        What is our refund policy for enterprise customers on annual billing?
                      </p>
                    </div>
                    <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                      JD
                    </div>
                  </div>

                  {/* Assistant Card */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-200/80 dark:border-slate-700/60">
                      <div className="flex items-center gap-2">
                        <div className="flex h-5 w-5 items-center justify-center rounded-md bg-indigo-600 text-white">
                          <Bot className="h-3 w-3" />
                        </div>
                        <span className="font-semibold text-slate-900 dark:text-white text-xs">
                          DeskAB Copilot
                        </span>
                        <span className="text-slate-400 text-xs">•</span>
                        <span className="text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Grounded with Citations
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">Latency: 280ms</span>
                    </div>

                    <p className="text-slate-800 dark:text-slate-200 text-sm leading-relaxed mb-4">
                      Enterprise customers on annual agreements can request a prorated refund within
                      the first 30 days of contract execution, minus standard processing fees{" "}
                      <button
                        onClick={() => setActiveCitation(activeCitation === 1 ? null : 1)}
                        className={`inline-flex items-center font-mono font-bold text-xs px-1.5 py-0.5 rounded transition-colors ${
                          activeCitation === 1
                            ? "bg-indigo-600 text-white"
                            : "bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200"
                        }`}
                      >
                        [1]
                      </button>
                      . After 30 days, fees are non-refundable, but credits may be applied toward
                      contract expansion or seat additions{" "}
                      <button
                        onClick={() => setActiveCitation(activeCitation === 2 ? null : 2)}
                        className={`inline-flex items-center font-mono font-bold text-xs px-1.5 py-0.5 rounded transition-colors ${
                          activeCitation === 2
                            ? "bg-indigo-600 text-white"
                            : "bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200"
                        }`}
                      >
                        [2]
                      </button>
                      .
                    </p>

                    {/* Verified Sources Box */}
                    <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-200 dark:border-slate-800 mb-3 space-y-2">
                      <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center justify-between">
                        <span>Verified Sources</span>
                        <span className="text-indigo-600 dark:text-indigo-400 lowercase font-normal">
                          click to preview
                        </span>
                      </div>

                      <div
                        onClick={() => setActiveCitation(1)}
                        className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer transition-colors ${
                          activeCitation === 1
                            ? "bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-300 dark:border-indigo-700 text-indigo-900 dark:text-indigo-100"
                            : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            [1]
                          </span>
                          <span className="font-medium truncate">
                            Master_Services_Agreement_2024.pdf
                          </span>
                          <span className="text-slate-400">(Page 14, § 4.2)</span>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      </div>

                      {activeCitation === 1 && (
                        <div className="p-2.5 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/60 text-xs text-indigo-900 dark:text-indigo-200 border-l-2 border-indigo-600 animate-fadeIn">
                          <span className="font-semibold block mb-0.5 text-indigo-700 dark:text-indigo-300">
                            Extracted Source Passage (Rank 1 • Similarity 0.94):
                          </span>
                          "...Annual subscribers may petition for prorated contract dissolution
                          within thirty (30) calendar days of commencement date subject to a 5%
                          administrative handling fee..."
                        </div>
                      )}

                      <div
                        onClick={() => setActiveCitation(2)}
                        className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer transition-colors ${
                          activeCitation === 2
                            ? "bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-300 dark:border-indigo-700 text-indigo-900 dark:text-indigo-100"
                            : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            [2]
                          </span>
                          <span className="font-medium truncate">Billing_FAQ_Internal.docx</span>
                          <span className="text-slate-400">(Section 8)</span>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      </div>

                      {activeCitation === 2 && (
                        <div className="p-2.5 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/60 text-xs text-indigo-900 dark:text-indigo-200 border-l-2 border-indigo-600 animate-fadeIn">
                          <span className="font-semibold block mb-0.5 text-indigo-700 dark:text-indigo-300">
                            Extracted Source Passage (Rank 2 • Similarity 0.88):
                          </span>
                          "...Post-30-day cancellations are ineligible for cash refunds; unused
                          balances can convert into expansion credits for enterprise licenses..."
                        </div>
                      )}
                    </div>

                    {/* Actions Row */}
                    <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                      <button
                        onClick={handleCopySample}
                        className="flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
                      >
                        {copiedSnippet ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy response
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => setShowDemoModal(true)}
                        className="flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
                      >
                        <Share2 className="h-3.5 w-3.5" /> Share with team
                      </button>
                      <button
                        onClick={() => setActiveCitation(1)}
                        className="flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" /> View original snippet
                      </button>
                    </div>
                  </div>
                </div>

                {/* Composer Mockup */}
                <div className="pt-2">
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-inner">
                    <input
                      type="text"
                      readOnly
                      value="What happens if a customer downgrades mid-cycle?"
                      className="bg-transparent flex-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200 focus:outline-hidden px-2 cursor-default"
                    />
                    <Link
                      to="/dashboard"
                      className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                      title="Send query"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Capabilities Highlight Bar */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-12 transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold mb-2">
                <FileCheck2 className="h-5 w-5" />
                <h3 className="text-base text-slate-900 dark:text-white">Page-Level Grounding</h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Every claim is bound to the exact page, section, and passage so your team can
                inspect and verify source documents directly in the Source Inspector.
              </p>
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold mb-2">
                <Zap className="h-5 w-5" />
                <h3 className="text-base text-slate-900 dark:text-white">Streaming & Low Latency</h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Server-Sent Events deliver answers token-by-token with sub-second vector search
                over dense MongoDB Atlas embeddings with measured time-to-first-token.
              </p>
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold mb-2">
                <Lock className="h-5 w-5" />
                <h3 className="text-base text-slate-900 dark:text-white">Threshold Verification</h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Configurable minimum similarity score threshold automatically intercepts
                out-of-scope inquiries and returns a clean not-found reply rather than guessing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section (3 Steps) */}
      <section id="how-it-works" className="py-20 sm:py-28 bg-slate-50 dark:bg-slate-950 transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-3 border border-indigo-200 dark:border-indigo-800">
              SIMPLE WORKFLOW
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
              How DeskAB works
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed">
              Connect your fragmented documentation stack into a singular, conversational
              intelligence engine.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
              <div>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-sm mb-6 border border-indigo-100 dark:border-indigo-900">
                  01
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Upload documents
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                  Drag and drop PDFs, DOCX, Markdown, or plain text files. The background pipeline
                  automatically extracts text, respects page boundaries, and generates dense vector
                  embeddings.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <FileCheck2 className="h-4 w-4 text-indigo-600" />
                <span>Automated page-aware ingestion</span>
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
              <div>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-sm mb-6 border border-indigo-100 dark:border-indigo-900">
                  02
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Ask questions
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                  Ask in plain natural language. DeskAB retrieves relevant passages using dense
                  semantic search with MongoDB Atlas and validates similarity scores against
                  confidence thresholds.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Search className="h-4 w-4 text-indigo-600" />
                <span>Semantic vector retrieval</span>
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
              <div>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-sm mb-6 border border-indigo-100 dark:border-indigo-900">
                  03
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Get cited answers
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                  Receive synthesized answers backed by direct clickable source references. Click
                  any citation chip to open the slide-over Source Inspector and view highlighted
                  excerpts.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                <span>Clickable citation inspectability</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid Section (6 Cards) */}
      <section id="features" className="py-20 sm:py-28 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-3 border border-indigo-200 dark:border-indigo-800">
              ENGINEERED FOR ACCURACY
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
              Enterprise-grade document capabilities
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed">
              Everything modern support, product, and operations teams need to operationalize
              company knowledge safely.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="p-7 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all">
              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">
                Connectors & Storage
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Document Upload & Sync
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Accepts PDF, DOCX, Markdown, and TXT files up to 10 MB each with automatic page
                parsing, storage quota monitoring, and pipeline status polling.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-7 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all">
              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">
                Auditability
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Direct Source Citations
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Page-level citations and highlighted document excerpts so your team can visually
                verify every single claim in real time via the slide-over inspector.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-7 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all">
              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">
                Performance
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Real-Time Streaming Answers
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Instantaneous token streaming with sub-second time-to-first-token powered by
                Server-Sent Events, complete with transparent response latency tracking.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-7 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all">
              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">
                Insights & Logs
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Comprehensive Chat History
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Searchable conversation logs, date-grouped threads, document-referenced filters,
                conversation starring, and full JSON audit log export capabilities.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-7 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all">
              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">
                Security & Isolation
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Strict User Data Isolation
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Every document, chunk, vector index, and chat session is strictly isolated to your
                authenticated account ID. User A can never inspect or retrieve User B's data.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-7 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all">
              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">
                Architecture
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Accurate Semantic Search
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                High-dimensional vector embeddings with cosine similarity matching and
                out-of-scope threshold checks to reject hallucinated responses when evidence is missing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section
        id="pricing"
        className="py-20 sm:py-28 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 transition-colors"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-3 border border-indigo-200 dark:border-indigo-800">
              TRANSPARENT PRICING
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
              Simple, predictable pricing for teams of all sizes
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed">
              Start free during public beta, upgrade anytime with Stripe to unlock 10 GB storage and
              high-speed priority vector retrieval.
            </p>

            {/* Monthly / Yearly Toggle */}
            <div className="mt-8 inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  billingCycle === "monthly"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Monthly billing
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("yearly")}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
                  billingCycle === "yearly"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span>Annual billing</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white">
                  Save 20%
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            {/* Plan 1: Free Starter */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Starter (Free Beta)
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-extrabold text-slate-900 dark:text-white">$0</span>
                  <span className="text-xs text-slate-400 font-medium">/ month</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                  Instant document intelligence for individuals and evaluation teams.
                </p>

                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>
                      <strong>500 MB</strong> document storage
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>PDF, DOCX, TXT, MD ingestion</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>Atlas dense vector search</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>Page-level Source Inspector</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>Full chat history & search</span>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <Link
                  to="/dashboard"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-sm transition-colors"
                >
                  Open Dashboard
                </Link>
              </div>
            </div>

            {/* Plan 2: Pro (Stripe Powered) */}
            <div className="relative bg-white dark:bg-slate-900 rounded-3xl p-8 border-2 border-indigo-600 shadow-xl flex flex-col justify-between">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold tracking-wide uppercase shadow-sm flex items-center gap-1">
                <Crown className="h-3 w-3" /> Most Popular
              </div>

              <div>
                <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">
                  Pro Plan
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                    {billingCycle === "yearly" ? "$24" : "$29"}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    / month {billingCycle === "yearly" && "(billed $290/yr)"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                  Expanded storage and high-speed priority RAG for support and engineering desks.
                </p>

                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>
                      <strong>10 GB</strong> document storage (20x capacity)
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Priority high-speed vector retrieval</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Sub-second SSE token streaming</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Unlimited chat queries & scope filters</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Audit log JSON exports & priority support</span>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <button
                  type="button"
                  onClick={() => handleUpgrade("pro")}
                  disabled={checkoutLoading}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-600/30 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {checkoutLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Redirecting to Stripe...
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" /> Upgrade to Pro with Stripe
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Plan 3: Enterprise */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Enterprise
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                    Custom
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                  Dedicated infrastructure, custom model endpoints, and SLA guarantees for
                  enterprise scale.
                </p>

                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>
                      <strong>Unlimited</strong> document storage quota
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>Dedicated tenant & vector cluster</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>Custom embedding & LLM models</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>99.9% availability SLA agreement</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>Dedicated technical account manager</span>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <button
                  type="button"
                  onClick={() => handleUpgrade("enterprise")}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Contact Sales →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action Banner */}
      <section className="py-16 sm:py-24 bg-slate-50 dark:bg-slate-950 transition-colors">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="relative rounded-3xl bg-slate-900 text-white p-8 sm:p-14 overflow-hidden border border-slate-800 shadow-2xl text-center">
            {/* Background lighting effect */}
            <div className="absolute top-0 right-1/4 w-96 h-96 bg-indigo-600/20 blur-3xl rounded-full pointer-events-none" />

            <div className="relative z-10 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold mb-6 border border-indigo-400/30">
                <Zap className="h-3.5 w-3.5 text-indigo-400" />
                <span>Fast 5-Minute Setup</span>
              </div>

              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 leading-tight">
                Ready to turn your documentation into answers?
              </h2>

              <p className="text-base sm:text-lg text-slate-300 mb-8 leading-relaxed font-normal">
                Empower your support team with instant, verified knowledge in under 5 minutes. No
                manual tagging, no re-indexing friction.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
                <Link
                  to={user ? "/dashboard" : "/auth"}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-base shadow-lg shadow-indigo-600/30 transition-all hover:-translate-y-0.5 active:translate-y-0"
                >
                  Start free trial <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  onClick={() => setShowDemoModal(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-base border border-slate-700 transition-colors"
                >
                  Schedule custom demo
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-y-2 gap-x-6 text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Unlimited doc uploads on trial</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Page-level citation inspector</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Cancel anytime with 1 click</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-10 transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Bot className="h-4 w-4" />
            </div>
            <span className="font-bold text-slate-900 dark:text-white">DeskAB</span>
            <span className="text-xs text-slate-400 ml-2">© 2024 DeskAB. All rights reserved.</span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              How it works
            </a>
            <a href="#pricing" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Pricing
            </a>
            <Link to="/privacy" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>

      {/* Demo Modal */}
      {showDemoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-base">
                <Play className="h-5 w-5 fill-indigo-600 dark:fill-indigo-400" />
                <span>Interactive DeskAB Tour</span>
              </div>
              <button
                onClick={() => setShowDemoModal(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
              Experience the full DeskAB workflow directly! The live dashboard allows you to upload
              real PDFs, chunk and embed documents, ask questions, stream responses, and inspect
              exact source citations in real time.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowDemoModal(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
              <Link
                to="/dashboard"
                onClick={() => setShowDemoModal(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
              >
                Open Dashboard Now
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
