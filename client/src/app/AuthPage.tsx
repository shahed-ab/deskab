import React, { useState } from "react";
import { useNavigate, useLocation, Link, Navigate } from "react-router-dom";
import {
  LogIn,
  UserPlus,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  ArrowRight,
  ShieldCheck,
  FileCheck2,
  LockKeyhole,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { cn } from "@/lib/utils";

export const AuthPage: React.FC = () => {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // If already authenticated, redirect to destination
  const locationState = location.state as { from?: { pathname?: string } } | null;
  const from = locationState?.from?.pathname || "/dashboard";
  if (user) {
    return <Navigate to={from} replace />;
  }

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Validation & error states
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const err = params.get("error");
    if (err) {
      setServerError(err.replace(/_/g, " "));
    }
  }, [location.search]);

  // Validate email format
  const validateEmail = (val: string): boolean => {
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    if (!val) {
      setEmailError("Email is required");
      return false;
    } else if (!isValid) {
      setEmailError("Please enter a valid work email address (e.g. name@company.com)");
      return false;
    }
    setEmailError(null);
    return true;
  };

  // Validate password complexity
  const validatePassword = (val: string): boolean => {
    if (!val) {
      setPasswordError("Password is required");
      return false;
    }
    if (val.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return false;
    }
    if (!/(?=.*[A-Za-z])(?=.*\d)/.test(val)) {
      setPasswordError("Password must contain at least one letter and one number");
      return false;
    }
    setPasswordError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const isEmailValid = validateEmail(email);
    const isPassValid = validatePassword(password);

    if (!isEmailValid || !isPassValid) {
      return;
    }

    if (mode === "signup") {
      if (password !== confirmPassword) {
        setConfirmError("Passwords do not match");
        return;
      } else {
        setConfirmError(null);
      }
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password, remember);
      } else {
        await register(name, email, password);
      }
      navigate(from, { replace: true });
    } catch (err) {
      setServerError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900">
      {/* Left Branding / Value Proposition Column */}
      <div className="lg:w-1/2 flex flex-col justify-between p-8 lg:p-16 bg-gradient-to-br from-white via-indigo-50/30 to-indigo-50/10 border-r border-slate-200">
        <div>
          {/* Logo & Category Badge */}
          <div className="flex items-center gap-3 mb-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900">DeskAB</span>
            </Link>
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-600">
              AI DOCOPS
            </span>
          </div>

          {/* Honest Status Chip (replacing SOC2 badge / engine claim per PRD 3) */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200 mb-8">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            AI Document Search • Grounded Page Citations
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight mb-4">
            Turn your company docs into{" "}
            <span className="text-indigo-600">instant, cited answers.</span>
          </h1>

          <p className="text-slate-600 text-base max-w-lg mb-10 leading-relaxed">
            Empower support engineers and CX agents to verify policies and procedures in seconds
            with grounded citations and source verification.
          </p>

          {/* Feature Highlights */}
          <div className="space-y-6 max-w-lg mb-12">
            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 flex-shrink-0">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  100% Traceable page citations
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Deep-links every resolution directly to source markdown, PDF, or document passage.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 flex-shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  Per-user isolated workspace
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Private vector search scoped strictly to your account with encrypted storage.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 flex-shrink-0">
                <LockKeyhole className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  Multi-format file ingestion
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Supports PDF, DOCX, TXT, and Markdown files with granular page-level chunking.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-slate-200/60 text-xs text-slate-400 flex flex-wrap gap-4 items-center justify-between">
          <span>© 2024 DeskAB, Inc. All rights reserved.</span>
          <div className="flex gap-4">
            <Link to="/" className="hover:text-slate-600">
              Privacy
            </Link>
            <Link to="/" className="hover:text-slate-600">
              Terms
            </Link>
            <Link to="/" className="hover:text-slate-600">
              Security
            </Link>
          </div>
        </div>
      </div>

      {/* Right Form Card Column */}
      <div className="lg:w-1/2 flex flex-col items-center justify-center p-6 lg:p-16">
        <div className="w-full max-w-md">
          {/* Top Pill Tab Switcher */}
          <div className="flex p-1 bg-slate-100 rounded-xl mb-8 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setServerError(null);
              }}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all",
                mode === "login"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <LogIn className="h-4 w-4" /> Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setServerError(null);
              }}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all",
                mode === "signup"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <UserPlus className="h-4 w-4" /> Sign up
            </button>
          </div>

          {/* Form Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {mode === "login"
                  ? "Enter your credentials to access your support workspace."
                  : "Get started with your AI-powered document knowledge base."}
              </p>
            </div>

            {/* Google OAuth */}
            <a
              href="/api/auth/google"
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-100 text-sm font-semibold shadow-xs transition-colors mb-6 cursor-pointer group"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{mode === "login" ? "Continue with Google" : "Sign up with Google"}</span>
            </a>

            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-slate-400 font-semibold tracking-wider">
                  Or continue with email
                </span>
              </div>
            </div>

            {/* Server Error Alert */}
            {serverError && (
              <div className="mb-5 flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                <AlertCircle className="h-4 w-4 flex-shrink-0 text-rose-600" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Work Email with screenshot matching red validation styling */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 uppercase">
                    Work email
                  </label>
                </div>
                <div className="relative">
                  <Mail
                    className={cn(
                      "absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4",
                      emailError ? "text-rose-500" : "text-slate-400"
                    )}
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) validateEmail(e.target.value);
                    }}
                    onBlur={(e) => validateEmail(e.target.value)}
                    placeholder="agent.support@company.com"
                    className={cn(
                      "w-full pl-10 pr-10 py-2.5 rounded-xl text-sm transition-colors focus:outline-none",
                      emailError
                        ? "bg-rose-50/40 border border-rose-300 text-slate-900 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                        : "bg-white border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    )}
                  />
                  {emailError && (
                    <AlertCircle className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-rose-500" />
                  )}
                </div>
                {emailError && (
                  <p className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
                    <span>⚠</span> {emailError}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 uppercase">
                    Password
                  </label>
                  {mode === "login" && (
                    <span className="text-xs text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer">
                      Forgot password?
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) validatePassword(e.target.value);
                    }}
                    onBlur={(e) => validatePassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className={cn(
                      "w-full pl-10 pr-10 py-2.5 bg-white rounded-xl text-sm transition-colors focus:outline-none",
                      passwordError
                        ? "border border-rose-300 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                        : "border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {passwordError && (
                  <p className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
                    <span>⚠</span> {passwordError}
                  </p>
                )}
              </div>

              {/* Confirm Password (on Sign up) */}
              {mode === "signup" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className={cn(
                        "w-full pl-10 pr-3.5 py-2.5 bg-white rounded-xl text-sm transition-colors focus:outline-none",
                        confirmError
                          ? "border border-rose-300 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                          : "border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      )}
                    />
                  </div>
                  {confirmError && (
                    <p className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
                      <span>⚠</span> {confirmError}
                    </p>
                  )}
                </div>
              )}

              {/* Remember this device */}
              {mode === "login" && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="remember"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label
                    htmlFor="remember"
                    className="text-xs text-slate-600 select-none cursor-pointer"
                  >
                    Remember this device for 30 days
                  </label>
                </div>
              )}

              {/* Submit CTA button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-3 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {submitting ? (
                  <span>Processing...</span>
                ) : (
                  <>
                    <span>{mode === "login" ? "Sign in to DeskAB" : "Create account"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Bottom Switcher */}
          <div className="mt-6 text-center text-sm text-slate-500">
            {mode === "login" ? (
              <>
                Don't have an account yet?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setServerError(null);
                  }}
                  className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  Sign up free
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setServerError(null);
                  }}
                  className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          <div className="mt-8 text-center text-xs text-slate-400 flex items-center justify-center gap-4">
            <span className="flex items-center gap-1">
              <Lock className="h-3 w-3 text-slate-400" /> 256-bit TLS Encryption
            </span>
            <span>•</span>
            <span>Secure Cookie Authentication</span>
          </div>
        </div>
      </div>
    </div>
  );
};
