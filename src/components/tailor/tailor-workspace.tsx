import * as React from "react";
import {
  Printer,
  RotateCcw,
  Sparkles,
  Check,
  Download,
  ArrowUpDown,
  ShieldCheck,
} from "lucide-react";
import { parseResumeSections } from "@/lib/engine/parser";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export interface TailorResumeOption {
  id: string;
  title: string;
  rawText: string;
}

export interface TailorAnalysisOption {
  id: string;
  resumeId: string;
  jobTitle: string;
  company: string;
  overallScore: number;
  suggestions: Array<{
    id: string;
    type: string;
    originalText: string | null;
    proposedText: string;
    state: string;
  }>;
}

export function TailorWorkspace({
  candidateName,
  candidateEmail,
  resumes,
  analyses,
  initialAnalysisId,
}: {
  candidateName: string;
  candidateEmail: string;
  resumes: TailorResumeOption[];
  analyses: TailorAnalysisOption[];
  initialAnalysisId?: string;
}) {
  const initialAnalysis =
    analyses.find((a) => a.id === initialAnalysisId) || analyses[0] || null;

  const [selectedResumeId, setSelectedResumeId] = React.useState(
    initialAnalysis?.resumeId || resumes[0]?.id || ""
  );
  const [selectedAnalysisId, setSelectedAnalysisId] = React.useState(
    initialAnalysis?.id || ""
  );

  const activeResume =
    resumes.find((r) => r.id === selectedResumeId) || resumes[0];
  const activeAnalysis = analyses.find((a) => a.id === selectedAnalysisId);

  const parsed = React.useMemo(() => {
    const clean = (activeResume?.rawText || "")
      .replace(/\[Page \d+\]/g, "")
      .trim();
    return parseResumeSections(clean);
  }, [activeResume]);

  const [summaryText, setSummaryText] = React.useState(parsed.summary);
  const [bullets, setBullets] = React.useState<
    Array<{ id: number; text: string; enabled: boolean; modified: boolean }>
  >(() =>
    parsed.experience.map((line, idx) => ({
      id: idx,
      text: line,
      enabled: true,
      modified: false,
    }))
  );
  const [skillsFirst, setSkillsFirst] = React.useState(false);

  function handleSelectResume(newResumeId: string) {
    setSelectedResumeId(newResumeId);
    const nextResume =
      resumes.find((r) => r.id === newResumeId) || resumes[0];
    const clean = (nextResume?.rawText || "")
      .replace(/\[Page \d+\]/g, "")
      .trim();
    const nextParsed = parseResumeSections(clean);
    setSummaryText(nextParsed.summary);
    setBullets(
      nextParsed.experience.map((line, idx) => ({
        id: idx,
        text: line,
        enabled: true,
        modified: false,
      }))
    );
  }

  function handleApplyRewrite(originalText: string | null, proposedText: string) {
    if (!originalText) return;
    const normOrig = originalText.replace(/^[-*•·]\s*/, "").trim().toLowerCase();
    setBullets((prev) =>
      prev.map((b) => {
        const normB = b.text.replace(/^[-*•·]\s*/, "").trim().toLowerCase();
        if (normB.includes(normOrig.slice(0, 28)) || normOrig.includes(normB.slice(0, 28))) {
          return { ...b, text: proposedText, modified: true, enabled: true };
        }
        return b;
      })
    );
  }

  function handleGenerateVerifiedSummary() {
    const topSkills = parsed.skills.slice(0, 6).join(", ");
    const roleHint = activeAnalysis
      ? `${activeAnalysis.jobTitle} (${activeAnalysis.company})`
      : "target engineering roles";
    const factualSummary = `${
      parsed.summary ? parsed.summary.replace(/\.$/, "") + "." : ""
    } Focused on ${roleHint} with verified hands-on experience in ${
      topSkills || "modern software engineering"
    }.`.trim();
    setSummaryText(factualSummary);
  }

  function handleResetToOriginal() {
    setSummaryText(parsed.summary);
    setBullets(
      parsed.experience.map((line, idx) => ({
        id: idx,
        text: line,
        enabled: true,
        modified: false,
      }))
    );
  }

  function handleDownloadTxt() {
    const enabledExp = bullets
      .filter((b) => b.enabled)
      .map((b) => (b.text.startsWith("-") ? b.text : `- ${b.text}`))
      .join("\n");

    const content = [
      candidateName.toUpperCase(),
      candidateEmail,
      "",
      "SUMMARY",
      summaryText,
      "",
      ...(skillsFirst
        ? [
            "SKILLS",
            parsed.skills.join(", "),
            "",
            "EXPERIENCE",
            enabledExp,
          ]
        : [
            "EXPERIENCE",
            enabledExp,
            "",
            "SKILLS",
            parsed.skills.join(", "),
          ]),
      ...(parsed.education.length > 0
        ? ["", "EDUCATION", ...parsed.education]
        : []),
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${candidateName.replace(/\s+/g, "_")}_Tailored_Resume.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const rewriteSuggestions = (activeAnalysis?.suggestions || []).filter(
    (s) => s.type === "REWRITE_BULLET" && s.originalText
  );

  return (
    <div className="space-y-6">
      {/* Controls Bar (Hidden when printing ATS PDF) */}
      <Card className="print:hidden border-indigo-500/25">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-500" />
                Fact-Locked Resume Tailoring Studio
              </CardTitle>
              <CardDescription className="text-xs">
                Toggle existing bullets, apply verified AI rewrites, reorder
                sections, and export a clean ATS-compliant PDF.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleResetToOriginal}
                className="gap-1 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Undo / Original</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleDownloadTxt}
                className="gap-1 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export TXT</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => window.print()}
                className="gap-1.5 text-xs"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Export Clean ATS PDF</span>
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-500">
              Source Resume
            </label>
            <select
              value={selectedResumeId}
              onChange={(e) => handleSelectResume(e.target.value)}
              className="mt-1 w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs"
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-500">
              Target Analysis Context
            </label>
            <select
              value={selectedAnalysisId}
              onChange={(e) => setSelectedAnalysisId(e.target.value)}
              className="mt-1 w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs"
            >
              <option value="">General ATS Polish</option>
              {analyses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.company} — {a.jobTitle} ({a.overallScore}%)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setSkillsFirst(!skillsFirst)}
              className="w-full h-9 gap-1.5 text-xs"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>
                Order: {skillsFirst ? "Skills → Experience" : "Experience → Skills"}
              </span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Side-by-Side Editor (Left, hidden on print) + Live ATS Document Preview (Right, full-page on print) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Controls & Bullet Toggles */}
        <div className="lg:col-span-5 space-y-4 print:hidden">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Targeted Summary</CardTitle>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleGenerateVerifiedSummary}
                  className="h-7 text-xs gap-1 text-indigo-600 dark:text-indigo-400"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Tailor from Verified Facts</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={4}
                value={summaryText}
                onChange={(e) => setSummaryText(e.target.value)}
                className="text-xs"
              />
            </CardContent>
          </Card>

          {rewriteSuggestions.length > 0 && (
            <Card className="border-emerald-500/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  AI Fact-Checked Rewrites ({rewriteSuggestions.length})
                </CardTitle>
                <CardDescription className="text-xs">
                  Click to adopt into your tailored document preview
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {rewriteSuggestions.map((sg) => (
                  <div
                    key={sg.id}
                    className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 space-y-2"
                  >
                    <p className="text-xs text-slate-800 dark:text-slate-200">
                      {sg.proposedText}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleApplyRewrite(sg.originalText, sg.proposedText)
                      }
                      className="h-7 text-xs gap-1"
                    >
                      <Check className="h-3 w-3 text-emerald-500" />
                      <span>Apply Rewrite</span>
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                Toggle Experience Bullets ({bullets.filter((b) => b.enabled).length}/
                {bullets.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Uncheck less relevant lines for this target role
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto">
              {bullets.map((b) => (
                <label
                  key={b.id}
                  className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900"
                >
                  <input
                    type="checkbox"
                    checked={b.enabled}
                    onChange={() =>
                      setBullets((prev) =>
                        prev.map((item) =>
                          item.id === b.id
                            ? { ...item, enabled: !item.enabled }
                            : item
                        )
                      )
                    }
                    className="mt-0.5 accent-indigo-600"
                  />
                  <div className="space-y-1 flex-1">
                    <span
                      className={
                        b.enabled
                          ? "text-slate-800 dark:text-slate-200"
                          : "line-through text-slate-400"
                      }
                    >
                      {b.text}
                    </span>
                    {b.modified && (
                      <div>
                        <Badge variant="strong" className="text-[10px]">
                          Suggestion Applied
                        </Badge>
                      </div>
                    )}
                  </div>
                </label>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Clean Printable ATS Resume Sheet */}
        <div className="lg:col-span-7 print:col-span-12">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 p-8 sm:p-10 shadow-sm print:shadow-none print:border-0 print:p-0 space-y-5">
            {/* Header */}
            <div className="border-b border-slate-300 pb-4">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {candidateName}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {candidateEmail}
                {activeAnalysis
                  ? ` • Tailored for ${activeAnalysis.jobTitle}`
                  : ""}
              </p>
            </div>

            {/* Summary */}
            {summaryText && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-700">
                  Professional Summary
                </h3>
                <p className="text-xs leading-relaxed text-slate-800">
                  {summaryText}
                </p>
              </section>
            )}

            {/* Dynamic Section Order: Skills vs Experience */}
            {skillsFirst && parsed.skills.length > 0 && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-700">
                  Technical Skills
                </h3>
                <p className="text-xs leading-relaxed text-slate-800">
                  {parsed.skills.join(" • ")}
                </p>
              </section>
            )}

            {/* Experience */}
            {bullets.some((b) => b.enabled) && (
              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-700">
                  Experience &amp; Impact
                </h3>
                <div className="space-y-1.5">
                  {bullets
                    .filter((b) => b.enabled)
                    .map((b) => {
                      const isRoleHeader =
                        !b.text.startsWith("-") &&
                        (b.text.includes("|") || /\(\d{4}/.test(b.text));
                      return isRoleHeader ? (
                        <div
                          key={b.id}
                          className="text-xs font-bold text-slate-900 pt-2 first:pt-0"
                        >
                          {b.text}
                        </div>
                      ) : (
                        <div
                          key={b.id}
                          className="text-xs leading-relaxed text-slate-800 pl-3"
                        >
                          • {b.text.replace(/^[-*•·]\s*/, "")}
                        </div>
                      );
                    })}
                </div>
              </section>
            )}

            {!skillsFirst && parsed.skills.length > 0 && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-700">
                  Technical Skills
                </h3>
                <p className="text-xs leading-relaxed text-slate-800">
                  {parsed.skills.join(" • ")}
                </p>
              </section>
            )}

            {/* Education */}
            {parsed.education.length > 0 && (
              <section className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-700">
                  Education
                </h3>
                {parsed.education.map((ed, idx) => (
                  <p key={idx} className="text-xs text-slate-800">
                    {ed}
                  </p>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
