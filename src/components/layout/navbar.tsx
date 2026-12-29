import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { Sparkles, Cpu, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Application Overview & Analytics",
    subtitle: "Real-time match scores, conversion funnel, and skill gap trends",
  },
  "/resumes": {
    title: "Resume Vault",
    subtitle: "Manage, extract, and inspect your source-of-truth resumes",
  },
  "/jobs": {
    title: "Target Job Library",
    subtitle: "Saved job descriptions and normalized requirement profiles",
  },
  "/analyze": {
    title: "Evidence Match Engine",
    subtitle:
      "Verify qualifications against role requirements with exact citations",
  },
  "/tracker": {
    title: "Application Tracker",
    subtitle: "Manage your pipeline from initial match to final offer",
  },
  "/tailor": {
    title: "Resume Tailoring Studio",
    subtitle: "Enhance bullet clarity and export clean ATS-friendly PDFs",
  },
  "/settings": {
    title: "Privacy, Data & Account Controls",
    subtitle: "Manage your uploaded resumes and account data ownership",
  },
  "/login": {
    title: "Candidate Sign In",
    subtitle: "Switch between Demo Sandbox and your personal workspace",
  },
};

const mobileLinks = [
  { name: "Dashboard", href: "/" },
  { name: "Resumes", href: "/resumes" },
  { name: "Jobs", href: "/jobs" },
  { name: "Analyze", href: "/analyze" },
  { name: "Tracker", href: "/tracker" },
  { name: "Tailor", href: "/tailor" },
  { name: "Settings", href: "/settings" },
];

export function Navbar() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const currentMeta = pathname.startsWith("/analysis/")
    ? {
        title: "Evidence Match Report",
        subtitle:
          "Transparent rubric breakdown, verbatim citations, and non-hallucinatory rewrites",
      }
    : pageTitles[pathname] || {
        title: "MatchCraft",
        subtitle: "Evidence-Backed AI Resume Matcher",
      };

  return (
    <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-30 print:hidden">
      <div className="h-16 px-4 sm:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentMeta.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block">
              {currentMeta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Cpu className="h-3.5 w-3.5 text-indigo-500" />
            <span>Evidence Engine Ready</span>
          </div>

          <Link to="/analyze">
            <Button size="sm" className="gap-1.5 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Match Analysis</span>
              <span className="sm:hidden">Analyze</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav className="md:hidden px-4 pb-3 pt-1 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
          {mobileLinks.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              onClick={() => setMobileOpen(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                pathname === item.href
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
