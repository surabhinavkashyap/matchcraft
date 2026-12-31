# MatchCraft

MatchCraft is an evidence-backed resume matcher that compares a candidate's resume against a job description and cites the resume text behind every match.

It is a local web app with a React + Vite frontend and an Express API. Matching uses deterministic parsers, optional Gemini or OpenAI calls, a quote verifier, and a fixed scoring rubric. The overall score is computed from classified requirements.

## Problem statement

Job seekers often paste a resume and a job description into a general chatbot and receive a confident match score plus rewritten bullets. Those answers can invent skills, employers, or metrics that never appeared in the source resume.

MatchCraft treats the uploaded or pasted resume as the source of truth. Each requirement is classified against that text, claimed quotes are checked against the stored resume, and rewrite suggestions are expected to reuse facts already present. Gaps are labeled so a missing skill is distinct from wording that is only partly aligned.

## Key features

- **Resume vault.** Upload a text-based PDF or `.txt` file (5 MB limit), or paste resume text. Multi-page PDFs keep `[Page N]` markers. Extracted text can be reviewed and edited before save. Parsed sections include summary, experience, skills, education, and certifications.
- **Job library.** Paste a job description to extract hard requirements, preferred qualifications, responsibilities, canonical tech keywords, and a seniority label. Requirements can be edited before save.
- **Match reports.** Choose a saved resume and either a saved job or a newly pasted description. The report shows a rubric score, category bars, a filterable requirement-to-evidence matrix, cited excerpts, and rewrite / reorder / learning suggestions that can be accepted, rejected, or copied.
- **Application tracker.** Analyses create or reuse an application record. The Kanban board covers Saved, Applied, Interview, Offer, and Rejected, with company/role search, minimum-score filters, and notes.
- **Tailoring studio.** Toggle existing experience lines, apply rewrite suggestions, switch skills/experience order, download a `.txt` resume, or print the preview (browser print / Save as PDF).
- **Dashboard and settings.** The dashboard shows average score, resume count, pipeline counts, top unmet requirements, and recent reports. Settings can clear workspace records or delete the account.
- **Demo workspace.** One-click sign-in as the seeded candidate Alex Morgan (`alex.morgan@matchcraft.dev`) after `npm run db:seed`.
- **Offline-capable matching.** Default `AI_PROVIDER=mock` runs a local evidence engine with no API key.

App routes: `/` dashboard, `/login`, `/resumes`, `/jobs`, `/analyze`, `/analysis/:id`, `/tracker`, `/tailor`, `/settings`.

## Tech stack

| Layer | Current implementation |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 6, Tailwind CSS 4 |
| Backend | Express 5, TypeScript, `tsx` |
| Database | Prisma 6 with SQLite by default (`file:./dev.db`) |
| Resume extraction | `unpdf` for PDFs; plain text for `.txt` |
| Validation | Zod schemas for environment variables and AI payloads |
| AI providers | `mock` (default), Google Gemini (`gemini-2.0-flash`), OpenAI (`gpt-4o-mini`) |
| Quality | ESLint 9; Node.js unit tests for parsing, aliases, quote checks, scoring, and the mock engine |

PostgreSQL is not the default. The Prisma schema provider is `sqlite`. `.env.example` notes that the schema provider can be changed to `postgresql`; this repository does not include Postgres migrations, a `directUrl`, or other Postgres-specific setup.

## Architecture overview

In development, Vite serves the SPA on port 3000 and proxies `/api` to the Express server on port 3001. In production, `npm run build` writes the SPA to `dist/`, and `npm start` serves both the API and those static files from the Express process.

```mermaid
flowchart LR
  Browser["React SPA<br/>Vite :3000"] -->|"/api proxy"| API["Express 5 API<br/>:3001"]
  API --> Auth["Session cookie<br/>matchcraft_user_id"]
  API --> Extract["PDF / TXT extraction<br/>unpdf"]
  API --> Parse["Deterministic parsers<br/>resume, job, aliases"]
  API --> AI["AI client<br/>Gemini / OpenAI / mock"]
  AI --> Schema["Zod payload check"]
  Schema --> Guard["Quote verifier<br/>and rubric score"]
  Guard --> DB[("SQLite via Prisma")]
  Auth --> DB
```

Authenticated API handlers load the user from the session cookie and scope reads and writes by `userId`.

## Folder structure

```
.
├── index.html                 # Vite HTML shell
├── package.json
├── vite.config.ts             # Dev server on :3000, /api proxy to :3001
├── eslint.config.mjs
├── tsconfig.json
├── .env.example
├── prisma/
│   ├── schema.prisma          # SQLite schema
│   └── seed.ts                # Demo candidate, resumes, jobs, sample analysis
├── server/
│   ├── index.ts               # Express routes, upload handling, production static serving
│   ├── auth.ts                # Cookie session helpers
│   └── env.ts                 # Loads .env, then .env.local if present
└── src/
    ├── main.tsx
    ├── App.tsx                # Client routes
    ├── pages/                 # Dashboard, login, resumes, jobs, analyze, report, tracker, tailor, settings
    ├── components/            # UI, upload, jobs, analysis, tracker, tailor, layout
    ├── context/auth-context.tsx
    ├── lib/
    │   ├── api.ts             # Browser fetch helpers
    │   ├── db.ts              # Prisma client
    │   ├── env.ts             # Zod-validated environment
    │   ├── engine/            # Resume parser, job parser, alias normalizer, scoring
    │   └── ai/                # Prompts, Zod schemas, provider client, mock engine
    └── tests/engine.test.ts
```

## Installation

Requires Node.js and npm.

```bash
npm install
cp .env.example .env
npx prisma db push
npm run db:seed
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

- `npm install` installs dependencies. Prisma Client is generated as part of install / `prisma db push`.
- Copy `.env.example` to `.env`. Prisma CLI reads `.env`. The Express server loads `.env` and, if present, `.env.local` (`.env.local` overrides).
- `npx prisma db push` creates the local SQLite database from `prisma/schema.prisma`.
- `npm run db:seed` inserts the demo candidate, three resumes, three jobs, and one sample analysis. Re-running seed replaces that demo user's resumes, jobs, and applications.
- `npm run dev` starts the API (`tsx watch server/index.ts`) and the Vite client together.

Other scripts:

| Command | Purpose |
| --- | --- |
| `npm run lint` | ESLint on `src` and `server` |
| `npm test` | Unit tests in `src/tests/engine.test.ts` |
| `npm run build` | Typecheck (`tsc --noEmit`) and Vite production build |
| `npm start` | Production Express server (`NODE_ENV=production`) |
| `npm run preview` | Vite preview of the frontend build |
| `npm run db:seed` | Seed the demo workspace |

Production default listen port is `3000` when `API_PORT` is unset. Development API default is `3001`.

On first visit, use **Continue as Alex Morgan** on `/login` after seeding, or create a workspace with email, optional name, and optional target role.

## Environment variables

Values below match `.env.example`. All of them are optional at runtime because `src/lib/env.ts` supplies defaults; copying the example file is still the supported local setup.

| Variable | Example / default | Role |
| --- | --- | --- |
| `APP_NAME` | `MatchCraft` | Returned by `GET /api/health` |
| `APP_URL` | `http://localhost:3000` | Validated as a URL; unused by request handlers |
| `API_PORT` | `3001` | Express listen port. Production falls back to `3000` if unset |
| `AI_PROVIDER` | `mock` | `mock`, `gemini`, or `openai` |
| `GEMINI_API_KEY` | empty | Required for live Gemini calls |
| `OPENAI_API_KEY` | empty | Required for live OpenAI calls |
| `DATABASE_URL` | `file:./dev.db` | Prisma SQLite URL. Relative SQLite paths resolve next to `prisma/schema.prisma` |

If `AI_PROVIDER` is `gemini` or `openai` but the matching key is missing, the call fails, the response is not valid JSON, or Zod validation fails, the server falls back to the mock engine and records `modelProvider` as `mock`.

## API routes

All routes are served by Express. Except health and the auth endpoints, handlers require a valid session cookie and return `401` when it is missing.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Status, app name, configured AI provider |
| `GET` | `/api/auth/me` | Cookie optional | Current user or `null` |
| `POST` | `/api/auth/demo` | No | Sign in as the demo user (creates the user if needed) |
| `POST` | `/api/auth/login` | No | Email sign-in / upsert; optional `name` and `role` |
| `POST` | `/api/auth/logout` | No | Sets the session cookie to `signed_out` |
| `GET` | `/api/dashboard` | Yes | User, resumes, applications with analyses |
| `GET` | `/api/resumes` | Yes | List resumes |
| `POST` | `/api/resumes/extract` | Yes | Multipart `file` upload; PDF or TXT extraction |
| `POST` | `/api/resumes` | Yes | Save resume text (minimum 40 characters) |
| `DELETE` | `/api/resumes/:id` | Yes | Delete a resume owned by the current user |
| `GET` | `/api/jobs` | Yes | List jobs |
| `POST` | `/api/jobs` | Yes | Save a job; optional `overrideParsed` from the UI preview |
| `DELETE` | `/api/jobs/:id` | Yes | Delete a job owned by the current user |
| `GET` | `/api/analyses` | Yes | Resume/job pickers and eight most recent analyses |
| `POST` | `/api/analyses/run` | Yes | Run a match for `resumeId` plus `jobId` or `inlineJob` |
| `GET` | `/api/analyses/:id` | Yes | Full analysis, evidences, and suggestions |
| `PATCH` | `/api/suggestions/:id` | Yes | Set suggestion `state` to `ACCEPTED`, `REJECTED`, or `PENDING` |
| `GET` | `/api/tracker` | Yes | Application cards with latest score |
| `PATCH` | `/api/tracker/:id` | Yes | Update status and/or notes; sets `appliedAt` on first move to `APPLIED` |
| `DELETE` | `/api/tracker/:id` | Yes | Delete an application |
| `GET` | `/api/tailor` | Yes | Candidate name/email, resumes, and recent analyses with suggestions |
| `GET` | `/api/settings` | Yes | Profile plus resume, job, and application counts |
| `POST` | `/api/privacy/clear` | Yes | Delete the user's applications, resumes, and jobs |
| `DELETE` | `/api/privacy/account` | Yes | Delete the user (cascades related rows) and sign out |

Unknown `/api/*` paths return JSON `404`. Upload and JSON parse errors return JSON `400`.

## Data model

Defined in `prisma/schema.prisma`. SQLite is the configured provider. Related rows use `onDelete: Cascade`.

**User** — `id`, unique `email`, optional `name`, optional `role` (default `"Job Seeker"`), timestamps. Owns resumes, jobs, and applications.

**Resume** — belongs to a user. Stores `title`, optional `fileName`, unused optional `fileUrl`, `rawText`, optional JSON `parsedSections`, timestamps.

**Job** — belongs to a user. Stores `company`, `title`, optional `location` and `sourceUrl`, `rawDescription`, optional JSON `parsedRequirements`, timestamps.

**Application** — links one user, resume, and job. Status is `SAVED` (default), `APPLIED`, `INTERVIEW`, `OFFER`, `REJECTED`, or `ARCHIVED`. Optional `notes`, `targetRole`, and `appliedAt`.

**Analysis** — belongs to an application. Stores `overallScore` (0–100), optional `skillsScore`, `experienceScore`, and `keywordsScore`, `status` (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `FAILED`; runs currently write `COMPLETED`), `modelProvider` (default `"mock"`), optional `summaryVerdict` and `errorMessage`.

**Evidence** — belongs to an analysis. Stores the requirement text, `importance` (`REQUIRED` or `PREFERRED`), classification, `confidence`, optional `resumeExcerpt` and `sourceSection`, and `explanation`.

**GeneratedSuggestion** — belongs to an analysis. Type is `REORDER`, `REWRITE_BULLET`, or `LEARNING_AREA`. Optional `originalText`, required `proposedText` and `rationale`. State is `PENDING`, `ACCEPTED`, or `REJECTED`.

Evidence classifications:

| Classification | Meaning in the product |
| --- | --- |
| `STRONGLY_SUPPORTED` | Direct support, with a cited resume excerpt when the pipeline keeps the quote |
| `PARTIALLY_SUPPORTED` | Some required skills or adjacent experience are present |
| `UNCLEAR` | Related wording exists, but the match is ambiguous |
| `NOT_EVIDENCED` | No usable support in the resume text |

## How matching and evidence checking work

1. **Resume intake.** PDF text is extracted with `unpdf` page by page. Files larger than 5 MB are rejected. After stripping `[Page N]` markers, fewer than 40 characters of text is treated as a scanned or image-based PDF; OCR is not implemented. `.txt` files are read as UTF-8. Saved resumes are re-parsed with `parseResumeSections`.
2. **Job parsing.** `parseJobDescription` splits required vs preferred lines from headers and bullets, collects responsibilities, detects seniority keywords, and extracts canonical skills. Aliases such as `JS` → JavaScript, `TS` → TypeScript, `K8s` → Kubernetes, and `Postgres` → PostgreSQL are recognized. Hard requirements are capped at 10 and preferred items at 6.
3. **Match payload.** `POST /api/analyses/run` loads the owned resume and job, creates an application if that pair is new, then calls `generateValidatedMatchPayload`. Gemini or OpenAI is used only when selected and keyed; otherwise the mock engine runs. Live responses must parse as JSON and satisfy `AIAnalysisPayloadSchema`.
4. **Mock engine.** The local engine searches resume lines for required skills and content tokens, cites the best matching line, and can mark adjacent skills (for example Docker/AWS next to Kubernetes) as `PARTIALLY_SUPPORTED`. Suggestions reuse existing lines: one reorder, one bullet rewrite, and a learning note when gaps exist.
5. **Quote verification.** `verifyAndSanitizeEvidences` normalizes whitespace and case, then checks that each `resumeExcerpt` appears in the raw resume (full excerpt of at least 8 characters, or a 40-character prefix of at least 15 characters). A `STRONGLY_SUPPORTED` item with no excerpt is downgraded to `UNCLEAR`. An excerpt that fails the check is removed; `STRONGLY_SUPPORTED` becomes `UNCLEAR`.
6. **Scoring.** `calculateDeterministicScore` maps classifications to points: strongly supported `1.0`, partial `0.5`, unclear `0.25`, not evidenced `0.0`. Overall score weights are 60% hard requirements, 25% experience/impact signals, and 15% preferred qualifications plus keyword coverage. Keyword coverage is the share of canonical job skills found in the resume. Experience scoring also looks at requirement wording and whether the resume contains impact metrics such as percentages or years.

The report UI reads the stored analysis. Suggestion accept/reject updates `GeneratedSuggestion.state`. The tailor studio can apply rewrite suggestions in the browser session; those edits are not written back to the saved resume record.

## Running tests

```bash
npm test
```

This runs Node's test runner through `tsx` against `src/tests/engine.test.ts`. The current suite covers:

- resume section parsing
- alias normalization and a `Go` / `Google` false-positive check
- job requirement splitting, short bullets, and inline `Preferred:` lines
- stripping of quotes that do not appear in the resume
- rubric weighting of hard requirements over preferred ones
- mock-engine schema validity on a zero-overlap resume/job pair

There are no API, database, or browser tests in this repository. `npm run lint` runs ESLint separately.

## Known limitations / Security notes

Authentication is demo-grade and is not suitable for a public deployment:

- Sign-in is email-only. There is no password, magic link, or third-party identity check.
- `POST /api/auth/login` upserts by email, so anyone who knows an existing address can open that workspace.
- The session cookie `matchcraft_user_id` stores the raw user id. The cookie is `httpOnly` and `SameSite=Lax`, and it is **not signed**. A client that can set that cookie to another user's id is treated as that user.
- Logout writes the cookie value `signed_out` rather than issuing a server-side session record.

Other current limits:

- SQLite is the supported default database. Postgres is only a schema-provider comment, not a documented or migrated path in this repo.
- PDF extraction needs a text layer. Scanned PDFs are rejected; OCR is not implemented. Uploaded files are parsed in memory and are not stored as files (`fileUrl` is unused).
- Live Gemini and OpenAI calls send resume and job text to those providers. Failures fall back to the mock engine.
- Quote checks are substring / prefix checks after whitespace and case normalization. They catch fabricated excerpts; they are not a full semantic audit of model explanations or rewrite suggestions.
- Tailor PDF export uses the browser print dialog. There is no server-side PDF generator.
- The tracker UI does not show an Archived column, although `ARCHIVED` exists on the Prisma enum.
- The app is set up for local use. This repository does not include a hosted deployment URL or production auth hardening.

## Future improvements

These are gaps relative to the current code, not committed roadmap items:

- Replace demo sign-in with real authentication and signed, server-verified sessions.
- Add OCR or a clearer scanned-PDF workflow.
- Persist tailor-studio edits, or export a generated PDF without relying on print.
- Add API and end-to-end tests around auth, uploads, and analysis runs.
- If Postgres is required, change the Prisma provider and add the matching connection setup and migrations.
- Surface live-provider failures in the UI instead of silently recording a mock result.
