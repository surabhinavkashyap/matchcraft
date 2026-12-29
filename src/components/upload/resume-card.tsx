import * as React from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Trash2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Calendar,
} from "lucide-react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ResumeCardProps {
  id: string;
  title: string;
  fileName: string | null;
  rawText: string;
  skills: string[];
  summary?: string;
  createdAt: string;
  onDeleted?: (id: string) => void;
}

export function ResumeCard({
  id,
  title,
  fileName,
  rawText,
  skills,
  summary,
  createdAt,
  onDeleted,
}: ResumeCardProps) {
  const [expanded, setExpanded] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.deleteResume(id);
      onDeleted?.(id);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card className="hover:border-indigo-500/30 transition-colors">
      <CardContent className="p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                {title}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                {fileName && <span>{fileName}</span>}
                <span>•</span>
                <span>{wordCount} words</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {createdAt}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link to={`/analyze?resumeId=${id}`}>
              <Button size="sm" variant="outline" className="gap-1.5 text-xs">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                <span>Match Role</span>
              </Button>
            </Link>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setExpanded(!expanded)}
              className="gap-1 text-xs"
            >
              <span>{expanded ? "Hide Text" : "Inspect"}</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              title="Delete resume"
              disabled={deleting}
              onClick={handleDelete}
              className="h-8 w-8 text-slate-400 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {summary && (
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
            {summary}
          </p>
        )}

        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {skills.slice(0, 12).map((skill) => (
              <Badge key={skill} variant="secondary" className="text-[11px]">
                {skill}
              </Badge>
            ))}
            {skills.length > 12 && (
              <Badge variant="outline" className="text-[11px]">
                +{skills.length - 12} more
              </Badge>
            )}
          </div>
        )}

        {expanded && (
          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Source-of-Truth Raw Text
            </div>
            <pre className="whitespace-pre-wrap font-mono text-xs bg-slate-50 dark:bg-slate-950 p-4 rounded-lg border border-slate-200 dark:border-slate-800 max-h-80 overflow-y-auto text-slate-700 dark:text-slate-300 leading-relaxed">
              {rawText}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
