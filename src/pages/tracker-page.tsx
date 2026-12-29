import * as React from "react";
import { Link } from "react-router-dom";
import { Kanban, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import {
  KanbanBoard,
  type TrackerApplicationItem,
} from "@/components/tracker/kanban-board";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export function TrackerPage() {
  const [items, setItems] = React.useState<TrackerApplicationItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    api
      .getTracker()
      .then((res) => {
        if (active) setItems(res.items);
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
        <span>Loading application tracker...</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <EmptyState
          icon={Kanban}
          title="No tracked applications yet"
          description="Run your first resume-to-job match analysis to automatically add roles to your Kanban pipeline."
        />
        <div className="flex justify-center">
          <Link to="/analyze">
            <Button>Run First Match Analysis</Button>
          </Link>
        </div>
      </div>
    );
  }

  return <KanbanBoard initialItems={items} />;
}
