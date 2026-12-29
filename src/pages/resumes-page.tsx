import * as React from "react";
import { FileText, Loader2 } from "lucide-react";
import { api, type ResumeRecord } from "@/lib/api";
import { ResumeUploader } from "@/components/upload/resume-uploader";
import { ResumeCard } from "@/components/upload/resume-card";
import { EmptyState } from "@/components/ui/empty-state";

export function ResumesPage() {
  const [resumes, setResumes] = React.useState<ResumeRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadResumes = React.useCallback(async () => {
    try {
      const data = await api.getResumes();
      setResumes(data.resumes);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadResumes();
  }, [loadResumes]);

  return (
    <div className="space-y-8">
      <ResumeUploader onSaved={() => void loadResumes()} />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Saved Resumes ({resumes.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every match report cites exact quotes from your selected resume.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-500 gap-2 text-sm">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
            <span>Loading resumes...</span>
          </div>
        ) : resumes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No resumes in your vault yet"
            description="Upload a PDF or paste your resume text above to start running evidence-backed match analyses."
          />
        ) : (
          <div className="space-y-3">
            {resumes.map((resume) => {
              const parsed = resume.parsedSections || {};
              return (
                <ResumeCard
                  key={resume.id}
                  id={resume.id}
                  title={resume.title}
                  fileName={resume.fileName}
                  rawText={resume.rawText}
                  skills={Array.isArray(parsed.skills) ? parsed.skills : []}
                  summary={parsed.summary}
                  createdAt={new Date(resume.createdAt).toLocaleDateString()}
                  onDeleted={(deletedId) =>
                    setResumes((prev) => prev.filter((r) => r.id !== deletedId))
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
