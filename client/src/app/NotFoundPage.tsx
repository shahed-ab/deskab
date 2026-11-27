import React from "react";
import { Link } from "react-router-dom";
import { Home, Headset } from "lucide-react";

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-b from-white via-indigo-50/20 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-slate-900 dark:text-white transition-colors duration-200">
      {/* Top Navbar */}
      <header className="flex items-center justify-between px-4 sm:px-8 py-5 border-b border-slate-100 dark:border-slate-800">
        <Link to="/" className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          DeskAB
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-400">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white">
            Features
          </Link>
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white">
            How it works
          </Link>
          <span className="text-slate-400 dark:text-slate-500 cursor-not-allowed">Free during beta</span>
        </nav>
        <div className="flex items-center gap-3">
          <Link
            to="/auth"
            className="text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-3 py-1.5"
          >
            Log in
          </Link>
          <Link
            to="/auth"
            className="text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg shadow-sm transition-colors"
          >
            Get started
          </Link>
          <div className="h-8 w-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">
            <span className="font-semibold">U</span>
          </div>
        </div>
      </header>

      {/* Main 404 Illustration and Content */}
      <main className="flex flex-col items-center justify-center text-center px-4 py-16 max-w-2xl mx-auto">
        {/* Custom Document & Search 404 Illustration */}
        <div className="relative mb-8">
          {/* Sparkles */}
          <div className="absolute -top-3 -left-6 text-indigo-400 text-lg">✦</div>
          <div className="absolute top-1 -right-6 text-emerald-400 text-sm">✦</div>
          <div className="absolute bottom-2 -left-4 text-cyan-400 text-xs">✦</div>
          <div className="absolute bottom-5 -right-6 text-indigo-500 text-base">✦</div>

          {/* Document Sheet Card */}
          <div className="w-32 h-36 bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-800 p-4 flex flex-col justify-between items-center relative overflow-hidden">
            <div className="w-full space-y-2 pt-1">
              <div className="h-1.5 w-12 bg-indigo-600 rounded-full" />
              <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full" />
              <div className="h-1.5 w-4/5 bg-slate-200 dark:bg-slate-700 rounded-full" />
              <div className="h-1.5 w-2/3 bg-indigo-400 rounded-full" />
            </div>

            {/* Magnifying Glass with Question Mark */}
            <div className="absolute bottom-4 right-4 h-14 w-14 rounded-full border-4 border-indigo-600 bg-white dark:bg-slate-900 flex items-center justify-center shadow-md">
              <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">?</span>
            </div>
          </div>
        </div>

        {/* Pill Badge */}
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold tracking-wider uppercase mb-5 border border-indigo-100 dark:border-indigo-900">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
          ERROR 404 • PAGE NOT FOUND
        </div>

        {/* Heading */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
          We couldn't find that page
        </h1>

        {/* Subtitle */}
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-lg mb-8 leading-relaxed">
          The page you're looking for doesn't exist, has been moved, or the link may be broken.
          Let's get you back on track.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-10">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm shadow-sm transition-colors"
          >
            <Home className="h-4 w-4" />
            Go to dashboard
          </Link>
          <a
            href="mailto:support@deskab.com"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-sm border border-slate-200 dark:border-slate-800 shadow-sm transition-colors"
          >
            <Headset className="h-4 w-4" />
            Contact support
          </a>
        </div>

        {/* Direct Navigation Links */}
        <div className="text-sm text-slate-500 dark:text-slate-400">
          Or jump to:{" "}
          <Link to="/documents" className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
            Documents
          </Link>
          <span className="mx-2 text-slate-300 dark:text-slate-700">•</span>
          <Link to="/chat" className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
            Chat
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-100 dark:border-slate-800 px-4 sm:px-8 py-6 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-4">
        <div>© 2024 DeskAB, Inc. All rights reserved.</div>
        <div className="flex items-center gap-6 flex-wrap justify-center">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white">
            Features
          </Link>
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white">
            How it works
          </Link>
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white">
            Privacy Policy
          </Link>
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white">
            Terms of Service
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default NotFoundPage;
