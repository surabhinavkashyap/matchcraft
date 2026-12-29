import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { api, type AnalyzePageData } from "@/lib/api";
import { AnalyzeRunner } from "@/components/analysis/analyze-runner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export function AnalyzePage() {
  const [searchParams] = useSearchParams();
  const [data, setData] = React.useState<AnalyzePageData | null>(null);
  const [loading, setLoading] = React.useState(true);

  const initialResumeId = searchParams.get("resumeId") || undefined;
  const initialJobId = searchParams.get("jobId") || undefined;

  React.useEffect(() => {
    let active = true;
    api
      .getAnalyzeData()
      .then((res) => {
        if (active) setData(res);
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
        <span>Loading match engine...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-sm">
        Could not load analysis data.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <AnalyzeRunner
        resumes={data.resumes}
        jobs={data.jobs}
        initialResumeId={initialResumeId}
        initialJobId={initialJobId}
      />

      {data.recentAnalyses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Saved Match Reports</CardTitle>
            <CardDescription>
              Revisit previous evidence-linked evaluations and tailored bullet
              suggestions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recentAnalyses.map((analysis) => {
              const strongCount = analysis.evidences.filter(
                (e) => e.classification === "STRONGLY_SUPPORTED"
              ).length;
              const gapCount = analysis.evidences.filter(
                (e) => e.classification === "NOT_EVIDENCED"
              ).length;

              return (
                <div
                  key={analysis.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40 transition-all gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {analysis.application.job.title}
                      </span>
                      <span className="text-xs text-slate-400">
                        • {analysis.application.job.company}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        Resume: {analysis.application.resume.title}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="strong" className="text-[11px]">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        {strongCount} Verified
                      </Badge>
                      {gapCount > 0 && (
                        <Badge variant="gap" className="text-[11px]">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          {gapCount} Missing
                        </Badge>
                      )}
                      <span className="text-[11px] text-slate-400">
                        {new Date(analysis.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 justify-between sm:justify-end">
                    <div className="text-right">
                      <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                        {analysis.overallScore}%
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Rubric Match
                      </div>
                    </div>
                    <Link to={`/analysis/${analysis.id}`}>
                      <Button size="sm" variant="outline" className="gap-1">
                        <span>Open Report</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
