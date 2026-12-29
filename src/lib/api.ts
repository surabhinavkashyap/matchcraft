import type { ParsedResumeSections } from "@/lib/engine/parser";
import type { ParsedJobRequirements } from "@/lib/engine/job-parser";
import type {
  ShowcaseEvidence,
  ShowcaseSuggestion,
} from "@/components/analysis/analysis-showcase";
import type {
  TrackerApplicationItem,
  TrackerStatus,
} from "@/components/tracker/kanban-board";
import type {
  TailorAnalysisOption,
  TailorResumeOption,
} from "@/components/tailor/tailor-workspace";

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: string | null;
}

export interface ResumeRecord {
  id: string;
  title: string;
  fileName: string | null;
  rawText: string;
  parsedSections: {
    skills?: string[];
    summary?: string;
  } | null;
  createdAt: string;
}

export interface JobRecord {
  id: string;
  company: string;
  title: string;
  location: string | null;
  sourceUrl: string | null;
  rawDescription: string;
  parsedRequirements: {
    hardRequirements?: string[];
    preferred?: string[];
    keywords?: string[];
    seniority?: string;
  } | null;
  createdAt: string;
}

export interface DashboardApplication {
  id: string;
  status: string;
  resumeId: string;
  jobId: string;
  job: JobRecord;
  analyses: Array<{
    id: string;
    overallScore: number;
    evidences: Array<{
      id: string;
      requirement: string;
      classification: string;
    }>;
  }>;
}

export interface DashboardData {
  user: AuthUser;
  resumes: ResumeRecord[];
  applications: DashboardApplication[];
}

export interface AnalyzePageData {
  resumes: Array<{ id: string; title: string; fileName: string | null }>;
  jobs: Array<{
    id: string;
    title: string;
    company: string;
    location: string | null;
  }>;
  recentAnalyses: Array<{
    id: string;
    overallScore: number;
    createdAt: string;
    application: {
      job: { title: string; company: string };
      resume: { title: string };
    };
    evidences: Array<{ classification: string }>;
  }>;
}

export interface AnalysisDetailData {
  analysis: {
    id: string;
    applicationId: string;
    overallScore: number;
    skillsScore: number | null;
    experienceScore: number | null;
    keywordsScore: number | null;
    modelProvider: string;
    summaryVerdict: string | null;
    application: {
      resumeId: string;
      resume: { title: string };
      job: { title: string; company: string };
    };
    evidences: ShowcaseEvidence[];
    suggestions: ShowcaseSuggestion[];
  };
}

export interface TailorPageData {
  candidateName: string;
  candidateEmail: string;
  resumes: TailorResumeOption[];
  analyses: TailorAnalysisOption[];
}

export interface SettingsPageData {
  user: AuthUser;
  resumeCount: number;
  jobCount: number;
  appCount: number;
}

export interface ExtractionResult {
  ok: boolean;
  error?: string;
  fileName?: string;
  rawText?: string;
  pageCount?: number;
  parsed?: ParsedResumeSections;
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    ...init,
    headers: {
      ...(init?.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      (data as { error?: string }).error || `Request failed (${res.status})`
    ) as Error & { status?: number; payload?: unknown };
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data as T;
}

export const api = {
  // Auth
  getMe: () => apiFetch<{ user: AuthUser | null }>("/api/auth/me"),
  loginAsDemo: () =>
    apiFetch<{ ok: boolean; user: AuthUser }>("/api/auth/demo", {
      method: "POST",
    }),
  loginWithEmail: (body: { email: string; name?: string; role?: string }) =>
    apiFetch<{ ok: boolean; user?: AuthUser; error?: string }>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),
  logout: () => apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  // Dashboard
  getDashboard: () => apiFetch<DashboardData>("/api/dashboard"),

  // Resumes
  getResumes: () => apiFetch<{ resumes: ResumeRecord[] }>("/api/resumes"),
  extractResumeFile: async (formData: FormData): Promise<ExtractionResult> => {
    const res = await fetch("/api/resumes/extract", {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    return (await res.json()) as ExtractionResult;
  },
  saveResume: async (input: {
    title: string;
    fileName?: string;
    rawText: string;
  }): Promise<{ ok: boolean; error?: string; resumeId?: string }> => {
    const res = await fetch("/api/resumes", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return (await res.json()) as {
      ok: boolean;
      error?: string;
      resumeId?: string;
    };
  },
  deleteResume: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/resumes/${id}`, { method: "DELETE" }),

  // Jobs
  getJobs: () => apiFetch<{ jobs: JobRecord[] }>("/api/jobs"),
  saveJob: async (input: {
    company: string;
    title: string;
    location?: string;
    sourceUrl?: string;
    rawDescription: string;
    overrideParsed?: ParsedJobRequirements;
  }): Promise<{ ok: boolean; error?: string; jobId?: string }> => {
    const res = await fetch("/api/jobs", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return (await res.json()) as {
      ok: boolean;
      error?: string;
      jobId?: string;
    };
  },
  deleteJob: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/jobs/${id}`, { method: "DELETE" }),

  // Analyses
  getAnalyzeData: () => apiFetch<AnalyzePageData>("/api/analyses"),
  runMatchAnalysis: async (input: {
    resumeId: string;
    jobId?: string;
    inlineJob?: {
      company: string;
      title: string;
      location?: string;
      rawDescription: string;
    };
  }): Promise<{ ok: boolean; error?: string; analysisId?: string }> => {
    const res = await fetch("/api/analyses/run", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return (await res.json()) as {
      ok: boolean;
      error?: string;
      analysisId?: string;
    };
  },
  getAnalysis: (id: string) =>
    apiFetch<AnalysisDetailData>(`/api/analyses/${id}`),
  updateSuggestionState: (input: {
    suggestionId: string;
    state: "ACCEPTED" | "REJECTED" | "PENDING";
  }) =>
    apiFetch<{ ok: boolean }>(`/api/suggestions/${input.suggestionId}`, {
      method: "PATCH",
      body: JSON.stringify({ state: input.state }),
    }),

  // Tracker
  getTracker: () =>
    apiFetch<{ items: TrackerApplicationItem[] }>("/api/tracker"),
  updateApplication: (input: {
    applicationId: string;
    status?: TrackerStatus;
    notes?: string;
  }) =>
    apiFetch<{ ok: boolean }>(`/api/tracker/${input.applicationId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: input.status, notes: input.notes }),
    }),
  deleteApplication: (applicationId: string) =>
    apiFetch<{ ok: boolean }>(`/api/tracker/${applicationId}`, {
      method: "DELETE",
    }),

  // Tailor
  getTailorData: () => apiFetch<TailorPageData>("/api/tailor"),

  // Settings & Privacy
  getSettings: () => apiFetch<SettingsPageData>("/api/settings"),
  clearWorkspaceData: () =>
    apiFetch<{ ok: boolean }>("/api/privacy/clear", { method: "POST" }),
  deleteAccount: () =>
    apiFetch<{ ok: boolean }>("/api/privacy/account", { method: "DELETE" }),
};
