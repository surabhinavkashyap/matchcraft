import * as React from "react";
import { Link } from "react-router-dom";
import {
  Kanban,
  ArrowUpRight,
  Trash2,
  Search,
  StickyNote,
  Check,
} from "lucide-react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

export type TrackerStatus =
  | "SAVED"
  | "APPLIED"
  | "INTERVIEW"
  | "OFFER"
  | "REJECTED"
  | "ARCHIVED";

export interface TrackerApplicationItem {
  id: string;
  status: TrackerStatus;
  notes: string | null;
  updatedAt: string;
  resumeId: string;
  resumeTitle: string;
  jobId: string;
  jobTitle: string;
  company: string;
  latestAnalysisId: string | null;
  latestScore: number | null;
}

const COLUMNS: Array<{ key: TrackerStatus; label: string; accent: string }> = [
  { key: "SAVED", label: "Saved", accent: "border-t-slate-400" },
  { key: "APPLIED", label: "Applied", accent: "border-t-indigo-500" },
  { key: "INTERVIEW", label: "Interview", accent: "border-t-amber-500" },
  { key: "OFFER", label: "Offer", accent: "border-t-emerald-500" },
  { key: "REJECTED", label: "Rejected", accent: "border-t-rose-500" },
];

export function KanbanBoard({
  initialItems,
}: {
  initialItems: TrackerApplicationItem[];
}) {
  const [items, setItems] = React.useState(initialItems);
  const [query, setQuery] = React.useState("");
  const [minScore, setMinScore] = React.useState<number>(0);
  const [editingNoteId, setEditingNoteId] = React.useState<string | null>(null);
  const [noteDraft, setNoteDraft] = React.useState("");

  const filtered = React.useMemo(() => {
    return items.filter((item) => {
      const q = query.trim().toLowerCase();
      if (
        q &&
        !item.company.toLowerCase().includes(q) &&
        !item.jobTitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (minScore > 0 && (item.latestScore ?? 0) < minScore) {
        return false;
      }
      return true;
    });
  }, [items, query, minScore]);

  async function handleStatusChange(id: string, status: TrackerStatus) {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, status } : it))
    );
    await api.updateApplication({ applicationId: id, status });
  }

  async function handleSaveNote(id: string) {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, notes: noteDraft } : it))
    );
    setEditingNoteId(null);
    await api.updateApplication({ applicationId: id, notes: noteDraft });
  }

  async function handleDelete(id: string) {
    setItems((prev) => prev.filter((it) => it.id !== id));
    await api.deleteApplication(id);
  }

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by company or role..."
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Min Match Score:</span>
            {[0, 60, 75, 85].map((threshold) => (
              <button
                key={threshold}
                type="button"
                onClick={() => setMinScore(threshold)}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  minScore === threshold
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {threshold === 0 ? "Any" : `${threshold}%+`}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {COLUMNS.map((col) => {
          const colItems = filtered.filter((i) => i.status === col.key);

          return (
            <div
              key={col.key}
              className={`rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 ${col.accent} bg-slate-100/60 dark:bg-slate-900/50 p-3 space-y-3 min-h-[340px]`}
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Kanban className="h-3.5 w-3.5 text-slate-400" />
                  {col.label}
                </span>
                <Badge variant="secondary" className="text-[11px]">
                  {colItems.length}
                </Badge>
              </div>

              <div className="space-y-2.5">
                {colItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {item.company}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                          {item.jobTitle}
                        </div>
                      </div>
                      {item.latestScore !== null && (
                        <Badge
                          variant={
                            item.latestScore >= 75
                              ? "strong"
                              : item.latestScore >= 55
                              ? "partial"
                              : "gap"
                          }
                          className="text-[11px] shrink-0"
                        >
                          {item.latestScore}%
                        </Badge>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-400 truncate">
                      Resume: {item.resumeTitle}
                    </div>

                    {/* Notes Preview / Inline Editor */}
                    {editingNoteId === item.id ? (
                      <div className="space-y-1.5">
                        <Textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Add interview dates, recruiter notes..."
                          className="text-xs min-h-[56px]"
                        />
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSaveNote(item.id)}
                            className="h-6 px-2 text-[11px] gap-1"
                          >
                            <Check className="h-3 w-3" />
                            Save
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(item.id);
                          setNoteDraft(item.notes || "");
                        }}
                        className="w-full text-left text-[11px] p-2 rounded-lg bg-slate-50 dark:bg-slate-950 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-start gap-1.5 cursor-pointer"
                      >
                        <StickyNote className="h-3 w-3 shrink-0 mt-0.5 text-indigo-400" />
                        <span className="line-clamp-2">
                          {item.notes || "Add note / follow-up..."}
                        </span>
                      </button>
                    )}

                    {/* Stage Selector & Actions */}
                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <select
                        aria-label="Application status"
                        value={item.status}
                        onChange={(e) =>
                          handleStatusChange(
                            item.id,
                            e.target.value as TrackerStatus
                          )
                        }
                        className="text-[11px] rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1">
                        <Link
                          to={
                            item.latestAnalysisId
                              ? `/analysis/${item.latestAnalysisId}`
                              : `/analyze?resumeId=${item.resumeId}&jobId=${item.jobId}`
                          }
                        >
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[11px] gap-0.5 text-indigo-600 dark:text-indigo-400"
                          >
                            <span>
                              {item.latestAnalysisId ? "Report" : "Analyze"}
                            </span>
                            <ArrowUpRight className="h-3 w-3" />
                          </Button>
                        </Link>
                        <button
                          type="button"
                          title="Remove application"
                          onClick={() => handleDelete(item.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
