import * as React from "react";
import { useParams, Link } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { api, type AnalysisDetailData } from "@/lib/api";
import { AnalysisShowcase } from "@/components/analysis/analysis-showcase";
import { Button } from "@/components/ui/button";

export function AnalysisReportPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = React.useState<AnalysisDetailData["analysis"] | null>(
    null
  );
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);

  React.useEffect(() => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setNotFound(false);
    api
      .getAnalysis(id)
      .then((res) => {
        if (active) setData(res.analysis);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-slate-500 gap-2 text-sm">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
        <span>Loading evidence report...</span>
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[45vh] text-center space-y-3">
        <AlertCircle className="h-10 w-10 text-rose-500" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Analysis Report Not Found
        </h2>
        <p className="text-xs text-slate-500 max-w-md">
          This match report does not exist or belongs to another account.
        </p>
        <Link to="/analyze">
          <Button size="sm">Back to Match Analysis</Button>
        </Link>
      </div>
    );
  }

  return (
    <AnalysisShowcase
      analysisId={data.id}
      applicationId={data.applicationId}
      resumeId={data.application.resumeId}
      resumeTitle={data.application.resume.title}
      jobTitle={data.application.job.title}
      company={data.application.job.company}
      overallScore={data.overallScore}
      skillsScore={data.skillsScore ?? data.overallScore}
      experienceScore={data.experienceScore ?? data.overallScore}
      keywordsScore={data.keywordsScore ?? data.overallScore}
      modelProvider={data.modelProvider}
      summaryVerdict={
        data.summaryVerdict ||
        "Evidence-backed match report comparing your verified resume against role requirements."
      }
      evidences={data.evidences}
      suggestions={data.suggestions}
    />
  );
}
