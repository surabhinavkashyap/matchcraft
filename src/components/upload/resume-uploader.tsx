import * as React from "react";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  RotateCcw,
  Save,
} from "lucide-react";
import { api } from "@/lib/api";
import { parseResumeSections } from "@/lib/engine/parser";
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

export function ResumeUploader({ onSaved }: { onSaved?: () => void }) {
  const [mode, setMode] = React.useState<"upload" | "paste">("upload");
  const [isDragging, setIsDragging] = React.useState(false);
  const [isExtracting, setIsExtracting] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  // Review state
  const [inReview, setInReview] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [fileName, setFileName] = React.useState<string | undefined>(undefined);
  const [pageCount, setPageCount] = React.useState<number>(1);
  const [rawText, setRawText] = React.useState("");

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const liveParsed = React.useMemo(() => {
    const stripped = rawText.replace(/\[Page \d+\]/g, "").trim();
    if (!stripped) return null;
    return parseResumeSections(stripped);
  }, [rawText]);

  async function handleFile(file: File) {
    setError(null);
    setSuccessMsg(null);

    if (file.size > 5 * 1024 * 1024) {
      setError("File exceeds 5MB maximum size limit.");
      return;
    }

    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".txt")) {
      setError("Unsupported file type. Please upload a .pdf or .txt file.");
      return;
    }

    setIsExtracting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.extractResumeFile(fd);
      if (!res.ok) {
        setError(res.error || "Extraction failed.");
        return;
      }
      setFileName(res.fileName);
      setTitle(res.fileName?.replace(/\.(pdf|txt)$/i, "") || "My Resume");
      setPageCount(res.pageCount || 1);
      setRawText(res.rawText || "");
      setInReview(true);
    } catch {
      setError("Unexpected error while reading file. Try pasting text instead.");
    } finally {
      setIsExtracting(false);
    }
  }

  async function handleSave() {
    setError(null);
    setSuccessMsg(null);
    setIsSaving(true);
    try {
      const res = await api.saveResume({
        title,
        fileName,
        rawText,
      });
      if (!res.ok) {
        setError(res.error || "Could not save resume.");
        return;
      }
      setSuccessMsg("Resume verified and saved to your vault!");
      setInReview(false);
      setRawText("");
      setTitle("");
      setFileName(undefined);
      onSaved?.();
    } catch {
      setError("Failed to save resume to database.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleReset() {
    setInReview(false);
    setRawText("");
    setTitle("");
    setFileName(undefined);
    setError(null);
  }

  return (
    <Card className="border-indigo-500/20">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <UploadCloud className="h-5 w-5 text-indigo-500" />
              Add Source-of-Truth Resume
            </CardTitle>
            <CardDescription>
              Upload a text-based PDF or paste your resume. You can review and
              edit extracted text before saving.
            </CardDescription>
          </div>
          {!inReview && (
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-1 bg-slate-100/70 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => {
                  setMode("upload");
                  setError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  mode === "upload"
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                Upload PDF / TXT
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("paste");
                  setError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  mode === "paste"
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                Paste Resume Text
              </button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Mode 1: Drag-and-Drop PDF Upload */}
        {!inReview && mode === "upload" && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const droppedFile = e.dataTransfer.files?.[0];
              if (droppedFile) handleFile(droppedFile);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-all cursor-pointer ${
              isDragging
                ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30"
                : "border-slate-300 dark:border-slate-800 hover:border-indigo-400 hover:bg-slate-50/80 dark:hover:bg-slate-900/50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              className="hidden"
              onChange={(e) => {
                const selected = e.target.files?.[0];
                if (selected) handleFile(selected);
              }}
            />
            {isExtracting ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Extracting text &amp; preserving page boundaries...
                </p>
              </div>
            ) : (
              <>
                <div className="h-12 w-12 rounded-full bg-indigo-50 dark:bg-indigo-950/70 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-3">
                  <FileText className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Drop your PDF resume here, or click to browse
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Supports text-based PDF and TXT up to 5MB
                </p>
              </>
            )}
          </div>
        )}

        {/* Mode 2: Manual Paste OR Editable Pre-Save Review Screen */}
        {(inReview || mode === "paste") && (
          <div className="space-y-4">
            {inReview && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-500/20 text-xs">
                <div className="flex items-center gap-2 font-medium text-indigo-700 dark:text-indigo-300">
                  <Sparkles className="h-4 w-4" />
                  <span>
                    Extracted {pageCount} page(s) from{" "}
                    <strong>{fileName}</strong> — review or edit below before
                    saving.
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                  className="h-7 text-xs gap-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  Upload Different File
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Resume Title
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Full-Stack Engineer Resume (2026)"
                />
              </div>
              <div className="flex items-end gap-2">
                {liveParsed && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pb-2">
                    <Badge variant="secondary">
                      {liveParsed.wordCount} words
                    </Badge>
                    <Badge variant="secondary">
                      {liveParsed.charCount} chars
                    </Badge>
                    <Badge variant="strong">
                      {liveParsed.skills.length} skills detected
                    </Badge>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Resume Text (Source of Truth)
              </label>
              <Textarea
                rows={11}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste your complete resume text here (Summary, Experience, Projects, Skills, Education)..."
                className="font-mono text-xs leading-relaxed"
              />
            </div>

            {/* Live Parsed Section Preview */}
            {liveParsed && liveParsed.skills.length > 0 && (
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Detected Skills Preview
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {liveParsed.skills.slice(0, 20).map((skill) => (
                    <Badge key={skill} variant="default" className="text-[11px]">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              {inReview && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
              )}
              <Button
                type="button"
                onClick={handleSave}
                disabled={isSaving || rawText.trim().length < 40}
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
                    <span>Save Resume to Vault</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
