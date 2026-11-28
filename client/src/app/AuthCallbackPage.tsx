import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useAuth } from "@/lib/auth/AuthContext";
import { getMeApi } from "@/lib/api/auth";
import { Loader2, AlertCircle, ArrowLeft } from "lucide-react";

export const AuthCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const token = searchParams.get("token");
    const error = searchParams.get("error");

    if (error) {
      setErrorMessage(error.replace(/_/g, " "));
      return;
    }

    if (token) {
      getMeApi(token)
        .then((data) => {
          setSession(token, data.user);
          navigate("/dashboard", { replace: true });
        })
        .catch(() => {
          setSession(token);
          navigate("/dashboard", { replace: true });
        });
    } else {
      setErrorMessage("No authentication token received from Google");
    }
  }, [searchParams, navigate, setSession]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-sm w-full text-center shadow-xl">
        {errorMessage ? (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Authentication Failed
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{errorMessage}</p>
            <div className="pt-2">
              <Link
                to="/auth"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Return to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400 mx-auto" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Completing Google Sign In
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Synchronizing your DeskAB workspace credentials...
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
