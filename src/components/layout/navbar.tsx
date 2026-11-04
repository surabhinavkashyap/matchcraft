"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, Cpu, Bell, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Application Overview",
    subtitle: "Real-time match scores and application progress",
  },
  "/resumes": {
    title: "Resume Vault",
    subtitle: "Manage, extract, and inspect your source-of-truth resumes",
  },
  "/jobs": {
    title: "Target Job Library",
    subtitle: "Saved job descriptions and extracted requirement profiles",
  },
  "/analyze": {
    title: "Evidence Match Engine",
    subtitle: "Verify qualifications against role requirements with exact citations",
  },
  "/tracker": {
    title: "Application Tracker",
    subtitle: "Manage your pipeline from initial match to final offer",
  },
  "/tailor": {
    title: "Resume Tailoring Studio",
    subtitle: "Enhance bullet clarity using only verified, factual experience",
  },
};

export function Navbar() {
  const pathname = usePathname();
  const currentMeta = pageTitles[pathname] || {
    title: "MatchCraft",
    subtitle: "Evidence-Backed AI Resume Matcher",
  };

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-30">
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {currentMeta.title}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {currentMeta.subtitle}
        </p>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        {/* Engine status indicator */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <Cpu className="h-3.5 w-3.5 text-indigo-500" />
          <span>Offline AI & Mock Ready</span>
        </div>

        {/* Quick action button */}
        <Link href="/analyze">
          <Button size="sm" className="gap-1.5 shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>New Match Analysis</span>
          </Button>
        </Link>
      </div>
    </header>
  );
}
