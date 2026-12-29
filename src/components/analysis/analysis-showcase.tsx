import * as React from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Quote,
  Sparkles,
  Check,
  X,
  Copy,
  FileEdit,
  Kanban,
  ShieldCheck,
  BookOpen,
  ArrowUpDown,
} from "lucide-react";
import { api } from "@/lib/api";
import { ScoreRing } from "@/components/analysis/score-ring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export interface ShowcaseEvidence {
  id: string;
  requirement: string;
  importance: string;
  classification:
    | "STRONGLY_SUPPORTED"
    | "PARTIALLY_SUPPORTED"
    | "NOT_EVIDENCED"
    | "UNCLEAR";
  confidence: number;
  resumeExcerpt: string | null;
  sourceSection: string | null;
  explanation: string;
}

export interface ShowcaseSuggestion {
  id: string;
  type: "REORDER" | "REWRITE_BULLET" | "LEARNING_AREA";
  originalText: string | null;
  proposedText: string;
  rationale: string;
  state: "PENDING" | "ACCEPTED" | "REJECTED";
}

interface AnalysisShowcaseProps {
  analysisId: string;
  applicationId: string;
  resumeId: string;
  resumeTitle: string;
  jobTitle: string;
  company: string;
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  keywordsScore: number;
  modelProvider: string;
  summaryVerdict: string;
  evidences: ShowcaseEvidence[];
  suggestions: ShowcaseSuggestion[];
}

export function AnalysisShowcase(props: AnalysisShowcaseProps) {
  const [filter, setFilter] = React.useState<
    "ALL" | "REQUIRED" | "PREFERRED" | "VERIFIED" | "GAPS"
  >("ALL");
  const [localSuggestions, setLocalSuggestions] = React.useState(
    props.suggestions
  );
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const filteredEvidences = React.useMemo(() => {
    return props.evidences.filter((e) => {
      if (filter === "REQUIRED") return e.importance === "REQUIRED";
      if (filter === "PREFERRED") return e.importance === "PREFERRED";
      if (filter === "VERIFIED")
        return e.classification === "STRONGLY_SUPPORTED";
      if (filter === "GAPS")
        return (
          e.classification === "NOT_EVIDENCED" ||
          e.classification === "PARTIALLY_SUPPORTED" ||
          e.classification === "UNCLEAR"
        );
      return true;
    });
  }, [props.evidences, filter]);

  const strongestQuotes = props.evidences.filter(
    (e) => e.classification === "STRONGLY_SUPPORTED" && e.resumeExcerpt
  );
  const wordingGaps = props.evidences.filter(
    (e) =>
      e.classification === "PARTIALLY_SUPPORTED" ||
      e.classification === "UNCLEAR"
  );
  const genuineMissing = props.evidences.filter(
    (e) => e.classification === "NOT_EVIDENCED"
  );

  async function handleSuggestionDecision(
    id: string,
    state: "ACCEPTED" | "REJECTED"
  ) {
    setLocalSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, state } : s))
    );
    await api.updateSuggestionState({ suggestionId: id, state });
  }

  function handleCopy(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  function renderClassificationBadge(
    c: ShowcaseEvidence["classification"]
  ) {
    switch (c) {
      case "STRONGLY_SUPPORTED":
        return (
          <Badge variant="strong">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Strongly Supported
          </Badge>
        );
      case "PARTIALLY_SUPPORTED":
        return (
          <Badge variant="partial">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Partially Supported
          </Badge>
        );
      case "UNCLEAR":
        return (
          <Badge variant="partial">
            <HelpCircle className="h-3 w-3 mr-1" />
            Ambiguous Wording
          </Badge>
        );
      case "NOT_EVIDENCED":
        return (
          <Badge variant="gap">
            <XCircle className="h-3 w-3 mr-1" />
            Not Evidenced
          </Badge>
        );
    }
  }

  return (
    <div className="space-y-8">
      {/* Top Executive Match Header */}
      <Card className="border-indigo-500/25 shadow-md">
        <CardHeader className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default" className="text-[11px]">
                  {props.company}
                </Badge>
                <Badge variant="outline" className="text-[11px]">
                  Resume: {props.resumeTitle}
                </Badge>
                <Badge variant="strong" className="text-[11px]">
                  <ShieldCheck className="h-3 w-3 mr-1" />
                  Quotes Verified ({props.modelProvider})
                </Badge>
              </div>
              <CardTitle className="text-xl sm:text-2xl pt-1">
                {props.jobTitle}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm max-w-3xl">
                {props.summaryVerdict}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link to={`/tailor?analysisId=${props.analysisId}`}>
                <Button size="sm" className="gap-1.5">
                  <FileEdit className="h-3.5 w-3.5" />
                  <span>Open in Tailor Studio</span>
                </Button>
              </Link>
              <Link to="/tracker">
                <Button size="sm" variant="outline" className="gap-1.5">
                  <Kanban className="h-3.5 w-3.5" />
                  <span>Track Application</span>
                </Button>
              </Link>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <ScoreRing
            overallScore={props.overallScore}
            skillsScore={props.skillsScore}
            experienceScore={props.experienceScore}
            keywordsScore={props.keywordsScore}
          />
        </CardContent>
      </Card>

      {/* Two-Column Summary: Strongest Evidence vs Honest Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Strongest Evidence Highlights */}
        <Card className="border-emerald-500/25">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Strongest Cited Evidence ({strongestQuotes.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Direct verbatim excerpts from your resume proving core role
              requirements
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {strongestQuotes.length === 0 ? (
              <p className="text-xs text-slate-500">
                No direct strong matches found yet. Check partial matches below
                to clarify your resume wording.
              </p>
            ) : (
              strongestQuotes.slice(0, 3).map((ev) => (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1.5"
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {ev.requirement}
                  </div>
                  <div className="flex items-start gap-2 text-xs text-emerald-800 dark:text-emerald-300 italic">
                    <Quote className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-70" />
                    <span>&ldquo;{ev.resumeExcerpt}&rdquo;</span>
                  </div>
                  {ev.sourceSection && (
                    <div className="text-[10px] text-slate-500">
                      Source: {ev.sourceSection}
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Honest Gaps Classifier: Missing Wording vs Genuinely Missing Skill */}
        <Card className="border-amber-500/25">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              Honest Gaps to Address ({wordingGaps.length + genuineMissing.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Separating skills phrased differently from skills genuinely absent
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {wordingGaps.length === 0 && genuineMissing.length === 0 ? (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                All extracted requirements are strongly evidenced in your
                resume!
              </p>
            ) : (
              <>
                {wordingGaps.map((wg) => (
                  <div
                    key={wg.id}
                    className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {wg.requirement}
                      </span>
                      <Badge variant="partial" className="text-[10px] shrink-0">
                        Clarify Wording
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {wg.explanation}
                    </p>
                  </div>
                ))}

                {genuineMissing.map((gm) => (
                  <div
                    key={gm.id}
                    className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {gm.requirement}
                      </span>
                      <Badge variant="gap" className="text-[10px] shrink-0">
                        Do Not Claim
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {gm.explanation}
                    </p>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filterable Requirement-to-Evidence Matrix */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg">
                Requirement-to-Evidence Matrix ({filteredEvidences.length})
              </CardTitle>
              <CardDescription>
                Every evaluation links to your source resume or explicitly flags
                missing proof
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["ALL", "All"],
                  ["REQUIRED", "Must-Have"],
                  ["PREFERRED", "Preferred"],
                  ["VERIFIED", "Verified"],
                  ["GAPS", "Gaps & Partial"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    filter === key
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {filteredEvidences.map((ev) => (
            <div
              key={ev.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        ev.importance === "REQUIRED" ? "default" : "secondary"
                      }
                      className="text-[10px]"
                    >
                      {ev.importance}
                    </Badge>
                    <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {ev.requirement}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">
                    {Math.round(ev.confidence * 100)}% conf.
                  </span>
                  {renderClassificationBadge(ev.classification)}
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400">
                {ev.explanation}
              </p>

              {ev.resumeExcerpt ? (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border-l-4 border-indigo-500 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                    <span>Cited Resume Excerpt</span>
                    {ev.sourceSection && <span>{ev.sourceSection}</span>}
                  </div>
                  <p className="italic">&ldquo;{ev.resumeExcerpt}&rdquo;</p>
                </div>
              ) : (
                <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                  No matching excerpt present in resume text.
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Non-Hallucinatory Suggestions & Before/After Diff Workflow */}
      <Card className="border-indigo-500/20">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-500" />
            Non-Hallucinatory Recommendations ({localSuggestions.length})
          </CardTitle>
          <CardDescription>
            Accept or reject suggested improvements. Accepted bullet rewrites
            sync directly to the Resume Tailor Studio.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {localSuggestions.map((sg) => {
            const typeIcon =
              sg.type === "REWRITE_BULLET" ? (
                <FileEdit className="h-3.5 w-3.5 mr-1" />
              ) : sg.type === "REORDER" ? (
                <ArrowUpDown className="h-3.5 w-3.5 mr-1" />
              ) : (
                <BookOpen className="h-3.5 w-3.5 mr-1" />
              );

            const typeLabel =
              sg.type === "REWRITE_BULLET"
                ? "Do Now: Fact-Preserving Rewrite"
                : sg.type === "REORDER"
                ? "Do Now: Highlight Existing Proof"
                : "Consider Learning (Do Not Claim)";

            return (
              <div
                key={sg.id}
                className={`p-4 rounded-xl border transition-all space-y-3 ${
                  sg.state === "ACCEPTED"
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : sg.state === "REJECTED"
                    ? "border-slate-200 dark:border-slate-800 opacity-55"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    variant={
                      sg.type === "LEARNING_AREA" ? "partial" : "default"
                    }
                    className="text-[11px]"
                  >
                    {typeIcon}
                    {typeLabel}
                  </Badge>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopy(sg.id, sg.proposedText)}
                      className="h-7 text-xs gap-1"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedId === sg.id ? "Copied!" : "Copy"}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={sg.state === "ACCEPTED" ? "success" : "outline"}
                      onClick={() =>
                        handleSuggestionDecision(sg.id, "ACCEPTED")
                      }
                      className="h-7 text-xs gap-1"
                    >
                      <Check className="h-3 w-3" />
                      <span>
                        {sg.state === "ACCEPTED" ? "Accepted" : "Accept"}
                      </span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        sg.state === "REJECTED" ? "destructive" : "ghost"
                      }
                      onClick={() =>
                        handleSuggestionDecision(sg.id, "REJECTED")
                      }
                      className="h-7 text-xs gap-1"
                    >
                      <X className="h-3 w-3" />
                      <span>
                        {sg.state === "REJECTED" ? "Rejected" : "Reject"}
                      </span>
                    </Button>
                  </div>
                </div>

                {/* Before vs After Diff View */}
                {sg.originalText ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-rose-500/5 border border-rose-500/20 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                        Before (Original Resume Excerpt)
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        {sg.originalText}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/25 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        After (Verified Facts Only)
                      </div>
                      <p className="text-xs text-slate-900 dark:text-slate-100 font-medium">
                        {sg.proposedText}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs text-slate-800 dark:text-slate-200">
                    {sg.proposedText}
                  </div>
                )}

                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  <strong>Why this suggestion:</strong> {sg.rationale}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
