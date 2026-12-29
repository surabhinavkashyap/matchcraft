import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Trash2,
  UserCheck,
  Database,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { api, type SettingsPageData } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export function SettingsPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [data, setData] = React.useState<SettingsPageData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  const loadSettings = React.useCallback(async () => {
    try {
      const res = await api.getSettings();
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function handleClearWorkspace() {
    setBusy(true);
    setStatusMsg(null);
    try {
      await api.clearWorkspaceData();
      await loadSettings();
      setStatusMsg("All resumes, jobs, and analyses have been cleared.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAccount() {
    setBusy(true);
    try {
      await api.deleteAccount();
      await refreshUser();
      navigate("/login");
    } finally {
      setBusy(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-slate-500 gap-2 text-sm">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
        <span>Loading settings...</span>
      </div>
    );
  }

  const { user, resumeCount, jobCount, appCount } = data;

  return (
    <div className="space-y-6 max-w-3xl">
      {statusMsg && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Account Summary */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-indigo-500" />
              Active Candidate Profile
            </CardTitle>
            <Badge variant="strong">Authenticated</Badge>
          </div>
          <CardDescription>
            All resumes, job descriptions, and analyses are strictly scoped to
            your account ID.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-400">Name</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {user.name || "Candidate"}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-400">Email</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
              {user.email}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-400">Stored Records</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {resumeCount} Resumes • {jobCount} Jobs • {appCount} Apps
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Privacy & Anti-Hallucination Guarantees */}
      <Card className="border-emerald-500/25">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
            Privacy &amp; Safety Guarantees
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            • <strong>Server-Side Ownership Enforcement:</strong> Every read,
            update, and delete action verifies session ownership against{" "}
            <code>userId</code> on the server.
          </p>
          <p>
            • <strong>Verbatim Evidence Verification:</strong> Generated quotes
            are deterministically checked against your uploaded resume text;
            unverified quotes are automatically stripped.
          </p>
          <p>
            • <strong>Full Data Ownership:</strong> Deleting your account
            triggers an immediate <code>ON DELETE CASCADE</code> across all
            resumes, jobs, applications, evidence citations, and suggestions.
          </p>
        </CardContent>
      </Card>

      {/* Destructive Data Controls */}
      <Card className="border-rose-500/30">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <Database className="h-4 w-4" />
            Data Retention &amp; Deletion Controls
          </CardTitle>
          <CardDescription className="text-xs">
            Permanently remove your uploaded resumes, analyses, or entire
            account from the database.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={handleClearWorkspace}
            className="gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
            <span>Delete All Resumes &amp; Analyses</span>
          </Button>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={busy}
            onClick={handleDeleteAccount}
            className="gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Account &amp; All Data</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
