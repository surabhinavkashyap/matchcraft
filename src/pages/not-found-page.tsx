import { Link } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-3">
      <AlertCircle className="h-10 w-10 text-indigo-500" />
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
        Page Not Found
      </h2>
      <p className="text-xs text-slate-500 max-w-md">
        The page you are looking for does not exist in MatchCraft.
      </p>
      <Link to="/">
        <Button size="sm">Return to Dashboard</Button>
      </Link>
    </div>
  );
}
