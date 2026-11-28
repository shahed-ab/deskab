import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/lib/auth/AuthContext";
import { ThemeProvider } from "@/lib/theme/ThemeContext";
import { AuthGuard } from "@/components/layout/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { LandingPage } from "@/app/LandingPage";
import { AuthPage } from "@/app/AuthPage";
import { AuthCallbackPage } from "@/app/AuthCallbackPage";
import { PrivacyPage } from "@/app/PrivacyPage";
import { TermsPage } from "@/app/TermsPage";
import { DashboardPage } from "@/app/DashboardPage";
import { DocumentsPage } from "@/app/DocumentsPage";
import { ChatPage } from "@/app/ChatPage";
import { HistoryPage } from "@/app/HistoryPage";
import { SettingsPage } from "@/app/SettingsPage";
import { NotFoundPage } from "@/app/NotFoundPage";

export default function App(): React.ReactElement {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />

            {/* Protected Logged-in App Shell */}
            <Route element={<AuthGuard />}>
              <Route element={<AppShell />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/documents" element={<DocumentsPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/chat/:conversationId" element={<ChatPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/app" element={<Navigate to="/dashboard" replace />} />
              </Route>
            </Route>

            {/* 404 Catch-All */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
