import * as React from "react";
import {
  Briefcase,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Plus,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  parseJobDescription,
  type ParsedJobRequirements,
} from "@/lib/engine/job-parser";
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

export function JobForm({ onSaved }: { onSaved?: () => void }) {
  const [company, setCompany] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [sourceUrl, setSourceUrl] = React.useState("");
  const [rawDescription, setRawDescription] = React.useState("");

  const [previewMode, setPreviewMode] = React.useState(false);
  const [parsed, setParsed] = React.useState<ParsedJobRequirements | null>(null);
  const [newReqText, setNewReqText] = React.useState("");

  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  function handleExtractPreview() {
    setError(null);
    setSuccess(null);
    if (!company.trim() || !title.trim()) {
      setError("Please enter both Company and Job Title first.");
      return;
    }
    if (rawDescription.trim().length < 30) {
      setError("Paste at least 30 characters of the job description.");
      return;
    }
    const extracted = parseJobDescription(rawDescription);
    setParsed(extracted);
    setPreviewMode(true);
  }

  function removeHardReq(idx: number) {
    if (!parsed) return;
    setParsed({
      ...parsed,
      hardRequirements: parsed.hardRequirements.filter((_, i) => i !== idx),
    });
  }

  function removePrefReq(idx: number) {
    if (!parsed) return;
    setParsed({
      ...parsed,
      preferred: parsed.preferred.filter((_, i) => i !== idx),
    });
  }

  function addCustomHardReq() {
    if (!parsed || !newReqText.trim()) return;
    setParsed({
      ...parsed,
      hardRequirements: [...parsed.hardRequirements, newReqText.trim()],
    });
    setNewReqText("");
  }

  async function handleSave() {
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      const res = await api.saveJob({
        company,
        title,
        location,
        sourceUrl,
        rawDescription,
        overrideParsed: parsed || undefined,
      });
      if (!res.ok) {
        setError(res.error || "Could not save job.");
        return;
      }
      setSuccess("Job saved to your Target Job Library!");
      setCompany("");
      setTitle("");
      setLocation("");
      setSourceUrl("");
      setRawDescription("");
      setParsed(null);
      setPreviewMode(false);
      onSaved?.();
    } catch {
      setError("Unexpected error saving job.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="border-indigo-500/20">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-indigo-500" />
          Add Target Job Description
        </CardTitle>
        <CardDescription>
          Paste a job description to automatically extract required vs.
          preferred qualifications and normalize tech aliases (e.g. JS →
          JavaScript, K8s → Kubernetes).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Job Title *
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Senior Full-Stack Engineer"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Company *
            </label>
            <Input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g., Stripe"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Location
            </label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Remote / Bengaluru"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Job Posting URL (optional)
            </label>
            <Input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Job Description *
            </label>
            <span className="text-[11px] text-slate-400">
              {rawDescription.length.toLocaleString()} / 30,000 characters
            </span>
          </div>
          <Textarea
            rows={8}
            value={rawDescription}
            onChange={(e) => {
              setRawDescription(e.target.value);
              if (previewMode) setPreviewMode(false);
            }}
            placeholder="Paste the full job description, including responsibilities, required qualifications, and nice-to-haves..."
            className="text-xs leading-relaxed"
          />
        </div>

        {/* Editable Extracted Signals Review */}
        {previewMode && parsed && (
          <div className="p-4 rounded-xl border border-indigo-500/25 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" />
                <span>
                  Extracted Signals (Editable before saving) • Seniority:{" "}
                  <strong>{parsed.seniority}</strong>
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {parsed.keywords.map((kw) => (
                  <Badge key={kw} variant="default" className="text-[11px]">
                    {kw}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Hard / Must-Have Requirements ({parsed.hardRequirements.length})
              </div>
              <div className="space-y-1.5">
                {parsed.hardRequirements.map((req, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                  >
                    <span className="text-slate-700 dark:text-slate-200">
                      {req}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeHardReq(idx)}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <Input
                  value={newReqText}
                  onChange={(e) => setNewReqText(e.target.value)}
                  placeholder="Add a custom requirement..."
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={addCustomHardReq}
                  className="gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </div>

            {parsed.preferred.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Preferred / Nice-to-Have ({parsed.preferred.length})
                </div>
                <div className="space-y-1.5">
                  {parsed.preferred.map((pref, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                    >
                      <span className="text-slate-600 dark:text-slate-300">
                        {pref}
                      </span>
                      <button
                        type="button"
                        onClick={() => removePrefReq(idx)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          {!previewMode && (
            <Button
              type="button"
              variant="outline"
              onClick={handleExtractPreview}
              disabled={rawDescription.trim().length < 30}
              className="gap-1.5"
            >
              <Sparkles className="h-4 w-4 text-indigo-500" />
              <span>Preview Extracted Requirements</span>
            </Button>
          )}
          <Button
            type="button"
            onClick={handleSave}
            disabled={
              isSaving ||
              !company.trim() ||
              !title.trim() ||
              rawDescription.trim().length < 30
            }
            className="gap-1.5"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save to Job Library</span>
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
