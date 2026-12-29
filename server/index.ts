import "./env";
import path from "path";
import express from "express";
import cookieParser from "cookie-parser";
import multer from "multer";
import { extractText } from "unpdf";
import type { ApplicationStatus } from "@prisma/client";
import { prisma } from "../src/lib/db";
import { env } from "../src/lib/env";
import { parseResumeSections } from "../src/lib/engine/parser";
import { parseJobDescription } from "../src/lib/engine/job-parser";
import {
  calculateDeterministicScore,
  verifyAndSanitizeEvidences,
} from "../src/lib/engine/scoring";
import { generateValidatedMatchPayload } from "../src/lib/ai/client";
import { DEMO_EMAIL, getCurrentUser, setSessionCookie } from "./auth";

const app = express();
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES },
});

app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use((req, _res, next) => {
  if (req.url.startsWith("/api")) {
    console.log(`[api] ${req.method} ${req.url}`);
  }
  next();
});

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    app: env.APP_NAME,
    aiProvider: env.AI_PROVIDER,
    timestamp: new Date().toISOString(),
  });
});

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
app.get("/api/auth/me", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    res.json({ user });
  } catch (err) {
    console.error("GET /api/auth/me failed:", err);
    res.status(500).json({ error: "Failed to load current user." });
  }
});

app.post("/api/auth/demo", async (_req, res) => {
  try {
    const demoUser = await prisma.user.upsert({
      where: { email: DEMO_EMAIL },
      update: {},
      create: {
        email: DEMO_EMAIL,
        name: "Alex Morgan",
        role: "Senior Full-Stack Engineer",
      },
    });

    setSessionCookie(res, demoUser.id, 1000 * 60 * 60 * 24 * 7);
    res.json({ ok: true, user: demoUser });
  } catch (err) {
    console.error("POST /api/auth/demo failed:", err);
    res.status(500).json({ ok: false, error: "Could not sign in as demo user." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const name = String(req.body?.name || "").trim() || "Candidate";
    const role = String(req.body?.role || "").trim() || "Software Engineer";

    if (!email || !email.includes("@")) {
      res.status(400).json({ ok: false, error: "Please provide a valid email address." });
      return;
    }

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        ...(name ? { name } : {}),
        ...(role ? { role } : {}),
      },
      create: {
        email,
        name,
        role,
      },
    });

    setSessionCookie(res, user.id, 1000 * 60 * 60 * 24 * 7);
    res.json({ ok: true, user });
  } catch (err) {
    console.error("POST /api/auth/login failed:", err);
    res.status(500).json({ ok: false, error: "Failed to sign in." });
  }
});

app.post("/api/auth/logout", (_req, res) => {
  setSessionCookie(res, "signed_out");
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
app.get("/api/dashboard", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const [resumes, applications] = await Promise.all([
      prisma.resume.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.application.findMany({
        where: { userId: user.id },
        include: {
          job: true,
          analyses: {
            orderBy: { createdAt: "desc" },
            include: {
              evidences: true,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    res.json({ user, resumes, applications });
  } catch (err) {
    console.error("GET /api/dashboard failed:", err);
    res.status(500).json({ error: "Failed to load dashboard data." });
  }
});

// ---------------------------------------------------------------------------
// Resumes
// ---------------------------------------------------------------------------
app.get("/api/resumes", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const resumes = await prisma.resume.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    res.json({ resumes });
  } catch (err) {
    console.error("GET /api/resumes failed:", err);
    res.status(500).json({ error: "Failed to load resumes." });
  }
});

app.post("/api/resumes/extract", upload.single("file"), async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false, error: "Please sign in before uploading a resume." });
      return;
    }

    const file = req.file;
    if (!file || file.size === 0) {
      res.status(400).json({ ok: false, error: "No file selected." });
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      res.status(400).json({ ok: false, error: "File exceeds the 5MB maximum size limit." });
      return;
    }

    const lowerName = file.originalname.toLowerCase();
    const isPdf = file.mimetype === "application/pdf" || lowerName.endsWith(".pdf");
    const isTxt = file.mimetype === "text/plain" || lowerName.endsWith(".txt");

    if (!isPdf && !isTxt) {
      res.status(400).json({
        ok: false,
        error: "Unsupported file format. Please upload a PDF (.pdf) or text (.txt) file.",
      });
      return;
    }

    let rawText = "";
    let pageCount = 1;

    if (isTxt) {
      rawText = file.buffer.toString("utf-8").trim();
    } else {
      const result = await extractText(new Uint8Array(file.buffer), {
        mergePages: false,
      });

      const pages = Array.isArray(result.text) ? result.text : [result.text];
      pageCount = result.totalPages || pages.length;

      rawText = pages
        .map((pageText, idx) =>
          pages.length > 1
            ? `[Page ${idx + 1}]\n${pageText.trim()}`
            : pageText.trim()
        )
        .join("\n\n")
        .trim();
    }

    const stripped = rawText.replace(/\[Page \d+\]/g, "").trim();
    if (stripped.length < 40) {
      res.json({
        ok: false,
        error:
          "This PDF appears to be scanned or image-based (OCR is not yet supported). Please use the 'Paste Resume Text' tab instead.",
      });
      return;
    }

    const parsed = parseResumeSections(stripped);

    res.json({
      ok: true,
      fileName: file.originalname,
      rawText,
      pageCount,
      parsed,
    });
  } catch (err) {
    console.error("Resume extraction failed:", err);
    res.status(500).json({
      ok: false,
      error:
        "Could not extract text from this PDF. Try another PDF or paste your resume text manually.",
    });
  }
});

app.post("/api/resumes", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false, error: "You must be signed in to save a resume." });
      return;
    }

    const cleanText = String(req.body?.rawText || "").trim();
    if (cleanText.length < 40) {
      res.status(400).json({
        ok: false,
        error: "Resume text is too short (minimum 40 characters).",
      });
      return;
    }

    const fileName = req.body?.fileName ? String(req.body.fileName) : undefined;
    const title =
      String(req.body?.title || "").trim() ||
      fileName?.replace(/\.(pdf|txt)$/i, "") ||
      "Untitled Resume";

    const strippedForParsing = cleanText.replace(/\[Page \d+\]/g, "").trim();
    const parsedSections = parseResumeSections(strippedForParsing);

    const created = await prisma.resume.create({
      data: {
        userId: user.id,
        title,
        fileName: fileName || null,
        rawText: cleanText,
        parsedSections: JSON.parse(JSON.stringify(parsedSections)),
      },
    });

    res.json({ ok: true, resumeId: created.id, resume: created });
  } catch (err) {
    console.error("POST /api/resumes failed:", err);
    res.status(500).json({ ok: false, error: "Failed to save resume to database." });
  }
});

app.delete("/api/resumes/:id", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false, error: "Unauthorized" });
      return;
    }

    await prisma.resume.deleteMany({
      where: {
        id: req.params.id,
        userId: user.id,
      },
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/resumes/:id failed:", err);
    res.status(500).json({ ok: false, error: "Failed to delete resume." });
  }
});

// ---------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------
app.get("/api/jobs", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const jobs = await prisma.job.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    res.json({ jobs });
  } catch (err) {
    console.error("GET /api/jobs failed:", err);
    res.status(500).json({ error: "Failed to load jobs." });
  }
});

app.post("/api/jobs", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false, error: "Please sign in to save a job." });
      return;
    }

    const company = String(req.body?.company || "").trim();
    const title = String(req.body?.title || "").trim();
    const rawDescription = String(req.body?.rawDescription || "").trim();
    const location = req.body?.location ? String(req.body.location).trim() : null;
    const sourceUrl = req.body?.sourceUrl ? String(req.body.sourceUrl).trim() : null;

    if (!company || !title) {
      res.status(400).json({ ok: false, error: "Company and Job Title are required." });
      return;
    }
    if (rawDescription.length < 30) {
      res.status(400).json({
        ok: false,
        error: "Job description is too short (minimum 30 characters).",
      });
      return;
    }
    if (rawDescription.length > 30000) {
      res.status(400).json({
        ok: false,
        error: "Job description exceeds maximum length (30,000 characters).",
      });
      return;
    }

    const parsedRequirements =
      req.body?.overrideParsed ?? parseJobDescription(rawDescription);

    const created = await prisma.job.create({
      data: {
        userId: user.id,
        company,
        title,
        location: location || null,
        sourceUrl: sourceUrl || null,
        rawDescription,
        parsedRequirements: JSON.parse(JSON.stringify(parsedRequirements)),
      },
    });

    res.json({ ok: true, jobId: created.id, job: created });
  } catch (err) {
    console.error("POST /api/jobs failed:", err);
    res.status(500).json({ ok: false, error: "Unexpected error saving job." });
  }
});

app.delete("/api/jobs/:id", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false, error: "Unauthorized" });
      return;
    }

    await prisma.job.deleteMany({
      where: {
        id: req.params.id,
        userId: user.id,
      },
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/jobs/:id failed:", err);
    res.status(500).json({ ok: false, error: "Failed to delete job." });
  }
});

// ---------------------------------------------------------------------------
// Analyses & Suggestions
// ---------------------------------------------------------------------------
app.get("/api/analyses", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const [resumes, jobs, recentAnalyses] = await Promise.all([
      prisma.resume.findMany({
        where: { userId: user.id },
        select: { id: true, title: true, fileName: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.job.findMany({
        where: { userId: user.id },
        select: { id: true, title: true, company: true, location: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.analysis.findMany({
        where: { application: { userId: user.id } },
        include: {
          application: {
            include: { job: true, resume: true },
          },
          evidences: true,
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

    res.json({ resumes, jobs, recentAnalyses });
  } catch (err) {
    console.error("GET /api/analyses failed:", err);
    res.status(500).json({ error: "Failed to load analysis data." });
  }
});

app.post("/api/analyses/run", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false, error: "Please sign in to run a match analysis." });
      return;
    }

    const { resumeId, jobId, inlineJob } = req.body || {};

    const resume = await prisma.resume.findFirst({
      where: { id: resumeId, userId: user.id },
    });
    if (!resume) {
      res.status(404).json({ ok: false, error: "Selected resume was not found in your vault." });
      return;
    }

    let job = jobId
      ? await prisma.job.findFirst({
          where: { id: jobId, userId: user.id },
        })
      : null;

    if (!job && inlineJob) {
      const company = String(inlineJob.company || "").trim();
      const title = String(inlineJob.title || "").trim();
      const rawDescription = String(inlineJob.rawDescription || "").trim();

      if (!company || !title || rawDescription.length < 30) {
        res.status(400).json({
          ok: false,
          error:
            "Please provide Company, Job Title, and at least 30 characters of Job Description.",
        });
        return;
      }

      const parsedReqs = parseJobDescription(rawDescription);
      job = await prisma.job.create({
        data: {
          userId: user.id,
          company,
          title,
          location: inlineJob.location?.trim() || null,
          rawDescription,
          parsedRequirements: JSON.parse(JSON.stringify(parsedReqs)),
        },
      });
    }

    if (!job) {
      res.status(400).json({ ok: false, error: "Please select or enter a target job." });
      return;
    }

    let application = await prisma.application.findFirst({
      where: {
        userId: user.id,
        resumeId: resume.id,
        jobId: job.id,
      },
    });

    if (!application) {
      application = await prisma.application.create({
        data: {
          userId: user.id,
          resumeId: resume.id,
          jobId: job.id,
          status: "SAVED",
          targetRole: job.title,
        },
      });
    }

    const parsedJobReqs = (job.parsedRequirements || {}) as {
      hardRequirements?: string[];
      preferred?: string[];
    };

    const { payload, providerUsed } = await generateValidatedMatchPayload({
      resumeText: resume.rawText,
      jobTitle: job.title,
      company: job.company,
      jobDescription: job.rawDescription,
      hardRequirements: parsedJobReqs.hardRequirements,
      preferredRequirements: parsedJobReqs.preferred,
    });

    const verifiedEvidences = verifyAndSanitizeEvidences(
      payload.evidences,
      resume.rawText
    );

    const scores = calculateDeterministicScore(
      verifiedEvidences,
      resume.rawText,
      job.rawDescription
    );

    const analysis = await prisma.analysis.create({
      data: {
        applicationId: application.id,
        overallScore: scores.overallScore,
        skillsScore: scores.skillsScore,
        experienceScore: scores.experienceScore,
        keywordsScore: scores.keywordsScore,
        status: "COMPLETED",
        modelProvider: providerUsed,
        summaryVerdict: payload.summaryVerdict,
        evidences: {
          create: verifiedEvidences.map((ev) => ({
            requirement: ev.requirement,
            importance: ev.importance,
            classification: ev.classification,
            confidence: ev.confidence,
            resumeExcerpt: ev.resumeExcerpt,
            sourceSection: ev.sourceSection,
            explanation: ev.explanation,
          })),
        },
        suggestions: {
          create: payload.suggestions.map((sg) => ({
            type: sg.type,
            originalText: sg.originalText,
            proposedText: sg.proposedText,
            rationale: sg.rationale,
            state: "PENDING",
          })),
        },
      },
    });

    res.json({ ok: true, analysisId: analysis.id });
  } catch (err) {
    console.error("POST /api/analyses/run failed:", err);
    res.status(500).json({ ok: false, error: "Unexpected error running match analysis." });
  }
});

app.get("/api/analyses/:id", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const analysis = await prisma.analysis.findFirst({
      where: {
        id: req.params.id,
        application: {
          userId: user.id,
        },
      },
      include: {
        application: {
          include: {
            job: true,
            resume: true,
          },
        },
        evidences: true,
        suggestions: true,
      },
    });

    if (!analysis) {
      res.status(404).json({ error: "Analysis not found." });
      return;
    }

    res.json({ analysis });
  } catch (err) {
    console.error("GET /api/analyses/:id failed:", err);
    res.status(500).json({ error: "Failed to load analysis." });
  }
});

app.patch("/api/suggestions/:id", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false });
      return;
    }

    const state = req.body?.state as "ACCEPTED" | "REJECTED" | "PENDING";
    if (!["ACCEPTED", "REJECTED", "PENDING"].includes(state)) {
      res.status(400).json({ ok: false, error: "Invalid state." });
      return;
    }

    const suggestion = await prisma.generatedSuggestion.findFirst({
      where: {
        id: req.params.id,
        analysis: {
          application: {
            userId: user.id,
          },
        },
      },
    });

    if (!suggestion) {
      res.status(404).json({ ok: false });
      return;
    }

    await prisma.generatedSuggestion.update({
      where: { id: suggestion.id },
      data: { state },
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/suggestions/:id failed:", err);
    res.status(500).json({ ok: false });
  }
});

// ---------------------------------------------------------------------------
// Tracker
// ---------------------------------------------------------------------------
app.get("/api/tracker", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const applications = await prisma.application.findMany({
      where: { userId: user.id },
      include: {
        job: true,
        resume: true,
        analyses: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const items = applications.map((appItem) => ({
      id: appItem.id,
      status: appItem.status,
      notes: appItem.notes,
      updatedAt: appItem.updatedAt.toLocaleDateString(),
      resumeId: appItem.resumeId,
      resumeTitle: appItem.resume.title,
      jobId: appItem.jobId,
      jobTitle: appItem.job.title,
      company: appItem.job.company,
      latestAnalysisId: appItem.analyses[0]?.id || null,
      latestScore: appItem.analyses[0]?.overallScore ?? null,
    }));

    res.json({ items });
  } catch (err) {
    console.error("GET /api/tracker failed:", err);
    res.status(500).json({ error: "Failed to load tracker." });
  }
});

app.patch("/api/tracker/:id", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false });
      return;
    }

    const existing = await prisma.application.findFirst({
      where: { id: req.params.id, userId: user.id },
    });
    if (!existing) {
      res.status(404).json({ ok: false });
      return;
    }

    const status = req.body?.status as ApplicationStatus | undefined;
    const notes = req.body?.notes as string | undefined;

    await prisma.application.update({
      where: { id: existing.id },
      data: {
        ...(status ? { status } : {}),
        ...(notes !== undefined ? { notes } : {}),
        ...(status === "APPLIED" && !existing.appliedAt
          ? { appliedAt: new Date() }
          : {}),
      },
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/tracker/:id failed:", err);
    res.status(500).json({ ok: false });
  }
});

app.delete("/api/tracker/:id", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false });
      return;
    }

    await prisma.application.deleteMany({
      where: { id: req.params.id, userId: user.id },
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/tracker/:id failed:", err);
    res.status(500).json({ ok: false });
  }
});

// ---------------------------------------------------------------------------
// Tailor
// ---------------------------------------------------------------------------
app.get("/api/tailor", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const [resumes, analyses] = await Promise.all([
      prisma.resume.findMany({
        where: { userId: user.id },
        select: { id: true, title: true, rawText: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.analysis.findMany({
        where: { application: { userId: user.id } },
        include: {
          application: { include: { job: true } },
          suggestions: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    res.json({
      candidateName: user.name || "Candidate",
      candidateEmail: user.email,
      resumes,
      analyses: analyses.map((a) => ({
        id: a.id,
        resumeId: a.application.resumeId,
        jobTitle: a.application.job.title,
        company: a.application.job.company,
        overallScore: a.overallScore,
        suggestions: a.suggestions,
      })),
    });
  } catch (err) {
    console.error("GET /api/tailor failed:", err);
    res.status(500).json({ error: "Failed to load tailor workspace." });
  }
});

// ---------------------------------------------------------------------------
// Settings & Privacy
// ---------------------------------------------------------------------------
app.get("/api/settings", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const [resumeCount, jobCount, appCount] = await Promise.all([
      prisma.resume.count({ where: { userId: user.id } }),
      prisma.job.count({ where: { userId: user.id } }),
      prisma.application.count({ where: { userId: user.id } }),
    ]);

    res.json({ user, resumeCount, jobCount, appCount });
  } catch (err) {
    console.error("GET /api/settings failed:", err);
    res.status(500).json({ error: "Failed to load settings." });
  }
});

app.post("/api/privacy/clear", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false });
      return;
    }

    await prisma.$transaction([
      prisma.application.deleteMany({ where: { userId: user.id } }),
      prisma.resume.deleteMany({ where: { userId: user.id } }),
      prisma.job.deleteMany({ where: { userId: user.id } }),
    ]);

    res.json({ ok: true });
  } catch (err) {
    console.error("POST /api/privacy/clear failed:", err);
    res.status(500).json({ ok: false });
  }
});

app.delete("/api/privacy/account", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      res.status(401).json({ ok: false });
      return;
    }

    await prisma.user.delete({
      where: { id: user.id },
    });

    setSessionCookie(res, "signed_out");
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/privacy/account failed:", err);
    res.status(500).json({ ok: false });
  }
});

// ---------------------------------------------------------------------------
// JSON 404 for unknown API routes + JSON error handler
// ---------------------------------------------------------------------------
app.use("/api", (_req, res) => {
  res.status(404).json({ ok: false, error: "API route not found." });
});

app.use(
  (
    err: Error & { status?: number; statusCode?: number; type?: string; code?: string },
    _req: express.Request,
    res: express.Response,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _next: express.NextFunction
  ) => {
    if (err.type === "entity.parse.failed") {
      res.status(400).json({ ok: false, error: "Malformed JSON in request body." });
      return;
    }
    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "File exceeds the 5MB maximum size limit."
          : err.message;
      res.status(400).json({ ok: false, error: message });
      return;
    }
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error("Unhandled API error:", err);
    res.status(status).json({
      ok: false,
      error: status >= 500 ? "Internal server error." : err.message,
    });
  }
);

// ---------------------------------------------------------------------------
// Production static SPA serving
// ---------------------------------------------------------------------------
if (process.env.NODE_ENV === "production") {
  const distDir = path.resolve(process.cwd(), "dist");
  app.use(express.static(distDir));
  app.get("/{*splat}", (_req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
}

const PORT = Number(process.env.API_PORT || (process.env.NODE_ENV === "production" ? 3000 : 3001));

app.listen(PORT, "127.0.0.1", () => {
  console.log(`MatchCraft API server listening on http://127.0.0.1:${PORT}`);
});
