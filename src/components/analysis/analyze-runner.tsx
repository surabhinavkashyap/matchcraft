import * as React from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Sparkles,
  FileText,
  Briefcase,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

interface ResumeOption {
  id: string;
  title: string;
  fileName: string | null;
}

interface JobOption {
  id: string;
  title: string;
  company: string;
  location: string | null;
}

const PIPELINE_STEPS = [
  "Parsing resume sections & page boundaries...",
  "Extracting required vs. preferred job signals...",
  "Auditing verbatim resume quotes (anti-hallucination check)...",
  "Calculating deterministic rubric score & bullet improvements...",
];

export function AnalyzeRunner({
  resumes,
  jobs,
  initialResumeId,
  initialJobId,
}: {
  resumes: ResumeOption[];
  jobs: JobOption[];
  initialResumeId?: string;
  initialJobId?: string;
}) {
  const navigate = useNavigate();

  const [selectedResumeId, setSelectedResumeId] = React.useState(
    initialResumeId || resumes[0]?.id || ""
  );
  const [jobMode, setJobMode] = React.useState<"saved" | "new">(
    jobs.length > 0 ? "saved" : "new"
  );
  const [selectedJobId, setSelectedJobId] = React.useState(
    initialJobId || jobs[0]?.id || ""
  );

  // Inline new job fields
  const [company, setCompany] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [rawDescription, setRawDescription] = React.useState("");

  const [isRunning, setIsRunning] = React.useState(false);
  const [activeStep, setActiveStep] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);

  async function handleRunMatch() {
    setError(null);
    if (!selectedResumeId) {
      setError("Please upload or select a resume first.");
      return;
    }
    if (jobMode === "saved" && !selectedJobId) {
      setError("Please select a saved job or switch to Paste New Job.");
      return;
    }
    if (
      jobMode === "new" &&
      (!company.trim() || !jobTitle.trim() || rawDescription.trim().length < 30)
    ) {
      setError(
        "Enter Company, Job Title, and at least 30 characters of job description."
      );
      return;
    }

    setIsRunning(true);
    setActiveStep(0);

    // Choreography step timer so user sees transparent pipeline stages
    const timer = setInterval(() => {
      setActiveStep((prev) =>
        prev < PIPELINE_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 380);

    try {
      const [res] = await Promise.all([
        api.runMatchAnalysis({
          resumeId: selectedResumeId,
          jobId: jobMode === "saved" ? selectedJobId : undefined,
          inlineJob:
            jobMode === "new"
              ? {
                  company,
                  title: jobTitle,
                  location,
                  rawDescription,
                }
              : undefined,
        }),
        new Promise((r) => setTimeout(r, 1200)),
      ]);

      clearInterval(timer);

      if (!res.ok || !res.analysisId) {
        setError(res.error || "Match analysis failed.");
        setIsRunning(false);
        return;
      }

      navigate(`/analysis/${res.analysisId}`);
    } catch {
      clearInterval(timer);
      setError("Unexpected error running match analysis.");
      setIsRunning(false);
    }
  }

  if (resumes.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <FileText className="h-10 w-10 text-indigo-500 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Upload a resume first to start matching
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            MatchCraft requires your real resume text so every score and
            recommendation can cite verifiable evidence.
          </p>
          <Link to="/resumes">
            <Button size="sm" className="mt-2">
              Go to Resume Vault
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-indigo-500/25 shadow-md">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-500" />
              Run Evidence-Backed Match Analysis
            </CardTitle>
            <CardDescription>
              Select a source-of-truth resume and compare it against a target
              job description.
            </CardDescription>
          </div>
          <Badge variant="strong" className="text-[11px]">
            <ShieldCheck className="h-3.5 w-3.5 mr-1" />
            Anti-Hallucination Guard Active
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isRunning ? (
          <div className="p-8 rounded-xl border border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-6 w-6 text-indigo-500 animate-spin" />
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Auditing Resume Against Job Requirements...
                </h4>
                <p className="text-xs text-slate-500">
                  Verifying every positive claim against exact resume quotes
                </p>
              </div>
            </div>
            <div className="space-y-2.5 pt-2">
              {PIPELINE_STEPS.map((step, idx) => {
                const done = idx < activeStep;
                const current = idx === activeStep;
                return (
                  <div
                    key={step}
                    className={`flex items-center gap-2.5 text-xs transition-opacity ${
                      idx > activeStep ? "opacity-40" : "opacity-100"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    ) : current ? (
                      <Loader2 className="h-4 w-4 text-indigo-500 animate-spin shrink-0" />
                    ) : (
                      <div className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-700 shrink-0" />
                    )}
                    <span
                      className={
                        current
                          ? "font-semibold text-indigo-600 dark:text-indigo-400"
                          : "text-slate-700 dark:text-slate-300"
                      }
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* Step 1: Select Resume */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-indigo-500" />
                1. Choose Resume ({resumes.length} in Vault)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {resumes.map((r) => {
                  const active = r.id === selectedResumeId;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedResumeId(r.id)}
                      className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/40 ring-1 ring-indigo-500"
                          : "border-slate-200 dark:border-slate-800 hover:border-indigo-400/50"
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {r.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {r.fileName || "Pasted source text"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Select or Paste Target Job */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5 text-indigo-500" />
                  2. Target Job Description
                </label>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 bg-slate-100/80 dark:bg-slate-900">
                  {jobs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setJobMode("saved")}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                        jobMode === "saved"
                          ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                          : "text-slate-500"
                      }`}
                    >
                      From Job Library ({jobs.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setJobMode("new")}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      jobMode === "new"
                        ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                        : "text-slate-500"
                    }`}
                  >
                    + Paste New Job
                  </button>
                </div>
              </div>

              {jobMode === "saved" && jobs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {jobs.map((j) => {
                    const active = j.id === selectedJobId;
                    return (
                      <button
                        key={j.id}
                        type="button"
                        onClick={() => setSelectedJobId(j.id)}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/40 ring-1 ring-indigo-500"
                            : "border-slate-200 dark:border-slate-800 hover:border-indigo-400/50"
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {j.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {j.company} {j.location ? `• ${j.location}` : ""}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="Job Title * (e.g. Backend Engineer)"
                    />
                    <Input
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Company * (e.g. Airbnb)"
                    />
                    <Input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Location (optional)"
                    />
                  </div>
                  <Textarea
                    rows={6}
                    value={rawDescription}
                    onChange={(e) => setRawDescription(e.target.value)}
                    placeholder="Paste full job description here..."
                    className="text-xs"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button size="lg" onClick={handleRunMatch} className="gap-2">
                <Sparkles className="h-4 w-4" />
                <span>Generate Evidence Match Report</span>
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
