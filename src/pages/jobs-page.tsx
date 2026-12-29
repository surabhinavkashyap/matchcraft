import * as React from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  MapPin,
  ExternalLink,
  Trash2,
  Sparkles,
  Loader2,
} from "lucide-react";
import { api, type JobRecord } from "@/lib/api";
import { JobForm } from "@/components/jobs/job-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export function JobsPage() {
  const [jobs, setJobs] = React.useState<JobRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadJobs = React.useCallback(async () => {
    try {
      const data = await api.getJobs();
      setJobs(data.jobs);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  async function handleDeleteJob(jobId: string) {
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
    await api.deleteJob(jobId);
  }

  return (
    <div className="space-y-8">
      <JobForm onSaved={() => void loadJobs()} />

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Saved Job Library ({jobs.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reusable target roles ready for one-click match comparisons.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-500 gap-2 text-sm">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
            <span>Loading jobs...</span>
          </div>
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No saved jobs yet"
            description="Paste your first target job description above to extract requirements and save it to your library."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jobs.map((job) => {
              const parsed = job.parsedRequirements || {};
              const hardReqs = Array.isArray(parsed.hardRequirements)
                ? parsed.hardRequirements
                : [];
              const prefReqs = Array.isArray(parsed.preferred)
                ? parsed.preferred
                : [];
              const keywords = Array.isArray(parsed.keywords)
                ? parsed.keywords
                : [];

              return (
                <Card
                  key={job.id}
                  className="hover:border-indigo-500/30 transition-colors flex flex-col justify-between"
                >
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                          {job.company.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                            {job.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {job.company}
                            </span>
                            {job.location && (
                              <span className="inline-flex items-center gap-0.5">
                                • <MapPin className="h-3 w-3" /> {job.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        title="Delete job"
                        onClick={() => void handleDeleteJob(job.id)}
                        className="h-8 w-8 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="default" className="text-[11px]">
                        {hardReqs.length} Hard Req(s)
                      </Badge>
                      {prefReqs.length > 0 && (
                        <Badge variant="secondary" className="text-[11px]">
                          {prefReqs.length} Preferred
                        </Badge>
                      )}
                      {parsed.seniority && (
                        <Badge variant="outline" className="text-[11px]">
                          {parsed.seniority}
                        </Badge>
                      )}
                    </div>

                    {hardReqs.length > 0 && (
                      <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc list-inside">
                        {hardReqs.slice(0, 3).map((r, i) => (
                          <li key={i} className="truncate">
                            {r}
                          </li>
                        ))}
                      </ul>
                    )}

                    {keywords.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {keywords.slice(0, 7).map((kw) => (
                          <span
                            key={kw}
                            className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
                      {job.sourceUrl ? (
                        <a
                          href={job.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-indigo-500"
                        >
                          <span>Posting</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          Saved {new Date(job.createdAt).toLocaleDateString()}
                        </span>
                      )}

                      <Link to={`/analyze?jobId=${job.id}`}>
                        <Button size="sm" className="gap-1.5 text-xs h-8">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Match Against Resume</span>
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
