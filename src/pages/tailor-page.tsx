import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FileEdit, Loader2 } from "lucide-react";
import { api, type TailorPageData } from "@/lib/api";
import { TailorWorkspace } from "@/components/tailor/tailor-workspace";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export function TailorPage() {
  const [searchParams] = useSearchParams();
  const initialAnalysisId = searchParams.get("analysisId") || undefined;
  const [data, setData] = React.useState<TailorPageData | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    api
      .getTailorData()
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
        <span>Loading tailoring studio...</span>
      </div>
    );
  }

  if (!data || data.resumes.length === 0) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={FileEdit}
          title="Upload a resume first to enter the Tailoring Studio"
          description="Your uploaded resume serves as the verified source of truth for tailoring and ATS PDF export."
        />
        <div className="flex justify-center">
          <Link to="/resumes">
            <Button>Go to Resume Vault</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <TailorWorkspace
      candidateName={data.candidateName}
      candidateEmail={data.candidateEmail}
      resumes={data.resumes}
      analyses={data.analyses}
      initialAnalysisId={initialAnalysisId}
    />
  );
}
