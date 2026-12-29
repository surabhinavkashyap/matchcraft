import * as React from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  FileText,
  Briefcase,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Loader2,
} from "lucide-react";
import { api, type DashboardData } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export function DashboardPage() {
  const [data, setData] = React.useState<DashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    api
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-slate-500 gap-2 text-sm">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
        <span>Loading dashboard...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-sm">
        {error || "Could not load dashboard data."}
      </div>
    );
  }

  const { user, resumes, applications } = data;

  const allAnalyses = applications.flatMap((app) => app.analyses);
  const averageScore =
    allAnalyses.length > 0
      ? Math.round(
          allAnalyses.reduce((sum, a) => sum + a.overallScore, 0) /
            allAnalyses.length
        )
      : 0;

  const statusCounts: Record<string, number> = {
    SAVED: 0,
    APPLIED: 0,
    INTERVIEW: 0,
    OFFER: 0,
    REJECTED: 0,
  };
  for (const app of applications) {
    if (statusCounts[app.status] !== undefined) {
      statusCounts[app.status] += 1;
    }
  }

  const gapFrequency = new Map<string, number>();
  for (const analysis of allAnalyses) {
    for (const ev of analysis.evidences) {
      if (ev.classification === "NOT_EVIDENCED") {
        gapFrequency.set(
          ev.requirement,
          (gapFrequency.get(ev.requirement) || 0) + 1
        );
      }
    }
  }
  const topMissingRequirements = Array.from(gapFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Hero Welcome Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 p-6 sm:p-8 text-white shadow-lg border border-indigo-800/40">
        <div className="relative z-10 max-w-2xl space-y-4">
          <Badge
            variant="default"
            className="bg-indigo-500/20 text-indigo-200 border-indigo-400/30 text-xs px-3 py-1"
          >
            <ShieldCheck className="h-3.5 w-3.5 mr-1 text-emerald-400" />
            Welcome back, {user.name || user.email}
          </Badge>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
            See how your real experience matches target roles.
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Upload your resume and paste a job description. MatchCraft extracts
            verified citations for every match and highlights true skill gaps
            without inventing experience.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/analyze">
              <Button
                size="lg"
                className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold shadow-md"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Start Match Analysis
              </Button>
            </Link>
            <Link to="/resumes">
              <Button
                variant="outline"
                size="lg"
                className="border-indigo-400/30 text-white hover:bg-indigo-900/50"
              >
                <FileText className="h-4 w-4 mr-2" />
                Upload Resume
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Live Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">
              Average Match Score
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
              <span>{allAnalyses.length > 0 ? `${averageScore}%` : "—"}</span>
              <TrendingUp className="h-5 w-5 text-emerald-500" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {allAnalyses.length > 0
                ? `Across ${allAnalyses.length} analyzed role(s) with verified citations`
                : "Run your first analysis to calculate match score"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">
              Resumes in Vault
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 flex items-center justify-between">
              <span>{resumes.length} Saved</span>
              <FileText className="h-5 w-5 text-indigo-500" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {resumes[0]?.title || "No resumes uploaded yet"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">
              Pipeline Conversion
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
              <span>{applications.length} Tracked</span>
              <Briefcase className="h-5 w-5 text-slate-400" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {statusCounts.INTERVIEW + statusCounts.OFFER} Interview/Offer •{" "}
              {statusCounts.APPLIED} Applied • {statusCounts.SAVED} Saved
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Insights: Pipeline Funnel + Top Missing Skills */}
      {applications.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-indigo-500" />
                Application Pipeline Funnel
              </CardTitle>
              <CardDescription className="text-xs">
                Breakdown across your active job search stages
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-5 gap-2 text-center">
              {(
                [
                  ["SAVED", "Saved"],
                  ["APPLIED", "Applied"],
                  ["INTERVIEW", "Interview"],
                  ["OFFER", "Offer"],
                  ["REJECTED", "Rejected"],
                ] as const
              ).map(([stage, label]) => (
                <div
                  key={stage}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  <div className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {statusCounts[stage]}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">
                    {label}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-500" />
                Top Unmet Requirements Across Roles
              </CardTitle>
              <CardDescription className="text-xs">
                Genuine gaps to prioritize in your learning roadmap
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {topMissingRequirements.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No unmet requirements detected across your analyzed roles!
                </p>
              ) : (
                topMissingRequirements.map(([req, count]) => (
                  <div
                    key={req}
                    className="flex items-center justify-between gap-2 text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  >
                    <span className="truncate text-slate-700 dark:text-slate-300">
                      {req}
                    </span>
                    <Badge variant="gap" className="text-[10px] shrink-0">
                      {count} role{count > 1 ? "s" : ""}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Match Reports */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Recent Match Reports</CardTitle>
              <CardDescription>
                Evidence-verified candidate match evaluations
              </CardDescription>
            </div>
            <Link to="/tracker">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-xs text-indigo-600 dark:text-indigo-400"
              >
                <span>Open Kanban Tracker</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {applications.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              No match reports yet for {user.name}. Upload a resume or switch to
              the Demo Candidate on{" "}
              <Link to="/login" className="text-indigo-500 underline">
                /login
              </Link>
              !
            </div>
          ) : (
            applications.map((app) => {
              const latestAnalysis = app.analyses[0];
              const strongCount =
                latestAnalysis?.evidences.filter(
                  (e) => e.classification === "STRONGLY_SUPPORTED"
                ).length ?? 0;
              const gapOrPartialCount =
                latestAnalysis?.evidences.filter(
                  (e) => e.classification !== "STRONGLY_SUPPORTED"
                ).length ?? 0;

              return (
                <div
                  key={app.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-indigo-500/40 transition-all gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="h-10 w-10 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                      {app.job.company.charAt(0)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                          {app.job.title}
                        </span>
                        <span className="text-xs text-slate-400">
                          • {app.job.company}
                        </span>
                        <Badge variant="secondary" className="text-[10px]">
                          {app.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        {latestAnalysis ? (
                          <>
                            <Badge variant="strong" className="text-[11px]">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              {strongCount} Verified Evidence
                            </Badge>
                            {gapOrPartialCount > 0 && (
                              <Badge variant="partial" className="text-[11px]">
                                <AlertCircle className="h-3 w-3 mr-1" />
                                {gapOrPartialCount} Partial / Gaps
                              </Badge>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Saved in library — ready to analyze
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="text-right">
                      <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                        {latestAnalysis ? `${latestAnalysis.overallScore}%` : "—"}
                      </span>
                      <p className="text-[10px] text-slate-400">
                        {latestAnalysis ? "Weighted Match" : "Not Analyzed"}
                      </p>
                    </div>
                    <Link
                      to={
                        latestAnalysis
                          ? `/analysis/${latestAnalysis.id}`
                          : `/analyze?resumeId=${app.resumeId}&jobId=${app.jobId}`
                      }
                    >
                      <Button size="sm" variant="outline" className="gap-1">
                        <span>
                          {latestAnalysis ? "Inspect Evidence" : "Run Match"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
