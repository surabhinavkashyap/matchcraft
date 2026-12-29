import * as React from "react";

interface ScoreRingProps {
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  keywordsScore: number;
}

export function ScoreRing({
  overallScore,
  skillsScore,
  experienceScore,
  keywordsScore,
}: ScoreRingProps) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, overallScore));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const ringColor =
    clamped >= 75
      ? "text-emerald-500"
      : clamped >= 50
      ? "text-amber-500"
      : "text-rose-500";

  const subBars = [
    { label: "Hard Requirements (60% weight)", value: skillsScore },
    { label: "Experience & Impact (25% weight)", value: experienceScore },
    { label: "Keywords & Preferred (15% weight)", value: keywordsScore },
  ];

  return (
    <div className="flex flex-col md:flex-row items-center gap-8">
      {/* Radial SVG Score Gauge */}
      <div className="relative flex items-center justify-center shrink-0">
        <svg className="h-36 w-36 -rotate-90" viewBox="0 0 140 140">
          <circle
            cx="70"
            cy="70"
            r={radius}
            stroke="currentColor"
            strokeWidth="12"
            fill="transparent"
            className="text-slate-200 dark:text-slate-800"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            stroke="currentColor"
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className={`${ringColor} transition-all duration-700`}
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            {clamped}%
          </span>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
            Rubric Score
          </span>
        </div>
      </div>

      {/* Category Breakdown Bars */}
      <div className="flex-1 w-full space-y-3">
        {subBars.map((bar) => (
          <div key={bar.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {bar.label}
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {bar.value}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                style={{ width: `${Math.max(4, Math.min(100, bar.value))}%` }}
              />
            </div>
          </div>
        ))}
        <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
          Transparent formula: Strongly Supported = 1.0, Partially Supported =
          0.5, Unclear = 0.25, Not Evidenced = 0.0. Never an opaque LLM guess.
        </p>
      </div>
    </div>
  );
}
