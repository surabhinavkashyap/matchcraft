import Link from "next/link";
import {
  Sparkles,
  FileText,
  Briefcase,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="space-y-8">
      {/* Hero Welcome Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 p-8 text-white shadow-lg border border-indigo-800/40">
        <div className="relative z-10 max-w-2xl space-y-4">
          <Badge
            variant="default"
            className="bg-indigo-500/20 text-indigo-200 border-indigo-400/30 text-xs px-3 py-1"
          >
            <ShieldCheck className="h-3.5 w-3.5 mr-1 text-emerald-400" />
            100% Evidence-Backed Verification
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
            See how your real experience matches target roles.
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Upload your resume and paste a job description. MatchCraft extracts verified
            citations for every match and highlights true skill gaps without inventing experience.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/analyze">
              <Button size="lg" className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold shadow-md">
                <Sparkles className="h-4 w-4 mr-2" />
                Start Match Analysis
              </Button>
            </Link>
            <Link href="/resumes">
              <Button variant="outline" size="lg" className="border-indigo-400/30 text-white hover:bg-indigo-900/50">
                <FileText className="h-4 w-4 mr-2" />
                Upload Resume
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Average Match Score</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
              <span>84%</span>
              <TrendingUp className="h-5 w-5 text-emerald-500" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Based on 3 analyzed roles with verified citations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Resumes in Vault</CardDescription>
            <CardTitle className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 flex items-center justify-between">
              <span>1 Active</span>
              <FileText className="h-5 w-5 text-indigo-500" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Alex Morgan (Senior Full-Stack.pdf)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Pipeline Status</CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
              <span>2 In Progress</span>
              <Briefcase className="h-5 w-5 text-slate-400" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              1 Interview scheduled, 1 under review
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Analyses Preview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Recent Match Reports</CardTitle>
              <CardDescription>
                Evidence-verified candidate match evaluations
              </CardDescription>
            </div>
            <Link href="/analyze">
              <Button variant="ghost" size="sm" className="gap-1 text-xs text-indigo-600 dark:text-indigo-400">
                <span>View all reports</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Sample Demo Match Card */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-indigo-500/40 transition-all gap-4">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                S
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                    Senior Full-Stack Engineer
                  </span>
                  <span className="text-xs text-slate-400">• Stripe</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <Badge variant="strong" className="text-[11px]">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    8 Requirements Verified
                  </Badge>
                  <Badge variant="partial" className="text-[11px]">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    2 Unclear Wording
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
              <div className="text-right">
                <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  88%
                </span>
                <p className="text-[10px] text-slate-400">Weighted Match</p>
              </div>
              <Link href="/analyze">
                <Button size="sm" variant="outline" className="gap-1">
                  <span>Inspect Evidence</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
