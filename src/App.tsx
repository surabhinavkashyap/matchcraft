import * as React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardPage } from "@/pages/dashboard-page";
import { LoginPage } from "@/pages/login-page";
import { ResumesPage } from "@/pages/resumes-page";
import { JobsPage } from "@/pages/jobs-page";
import { AnalyzePage } from "@/pages/analyze-page";
import { AnalysisReportPage } from "@/pages/analysis-report-page";
import { TrackerPage } from "@/pages/tracker-page";
import { TailorPage } from "@/pages/tailor-page";
import { SettingsPage } from "@/pages/settings-page";
import { NotFoundPage } from "@/pages/not-found-page";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-slate-500 gap-2 text-sm">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
        <span>Loading workspace...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <AppShell>
      <Routes>
        <Route
          path="/"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/resumes"
          element={
            <RequireAuth>
              <ResumesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/jobs"
          element={
            <RequireAuth>
              <JobsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/analyze"
          element={
            <RequireAuth>
              <AnalyzePage />
            </RequireAuth>
          }
        />
        <Route
          path="/analysis/:id"
          element={
            <RequireAuth>
              <AnalysisReportPage />
            </RequireAuth>
          }
        />
        <Route
          path="/tracker"
          element={
            <RequireAuth>
              <TrackerPage />
            </RequireAuth>
          }
        />
        <Route
          path="/tailor"
          element={
            <RequireAuth>
              <TailorPage />
            </RequireAuth>
          }
        />
        <Route
          path="/settings"
          element={
            <RequireAuth>
              <SettingsPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}
