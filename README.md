# MatchCraft — Evidence-Backed AI Resume Matcher

**See how your real experience matches a target role — without hallucinating qualifications.**

MatchCraft compares a candidate's source-of-truth resume (PDF or text) against a target job description, generating a transparent rubric match score, **verbatim quote citations** for every supported requirement, honest gap classification (separating ambiguous wording from genuinely absent skills), and fact-locked bullet rewrites.

---

## Core Safety & Product Principles

1. **Zero Hallucination Guardrail**: Every `STRONGLY_SUPPORTED` claim is deterministically checked (`verifyAndSanitizeEvidences`) against the candidate's raw resume text. Any unverified quote is automatically stripped and downgraded.
2. **Transparent Rubric Scoring**: Overall scores are computed deterministically from structured classifications (`60% Hard Requirements`, `25% Experience & Impact`, `15% Preferred & Keywords`), never from an opaque LLM number.
3. **Honest Gap Classification**: Distinguishes *"Skill present or adjacent, clarify wording"* (`PARTIALLY_SUPPORTED` / `UNCLEAR`) from *"Not evidenced — do not claim"* (`NOT_EVIDENCED`).
4. **Offline / Zero-Cost Demo Ready**: Works out of the box with `AI_PROVIDER="mock"` (deterministic local evidence matcher) and seamlessly upgrades to **Google Gemini** (`AI_PROVIDER="gemini"`) or **OpenAI** (`AI_PROVIDER="openai"`).
5. **Candidate Privacy & Ownership**: All records enforce server-side `userId` ownership checks, with one-click data clearing and full `ON DELETE CASCADE` account deletion in `/settings`.

---

## Architecture

```mermaid
flowchart LR
    UI["Next.js App Router UI"] --> SA["Server Actions (Auth & Ownership Guard)"]
    SA --> PDF["unpdf Text & Page Extractor"]
    SA --> Parser["Section & Job Signal Parser + Alias Normalizer"]
    SA --> AI["AI Client (Gemini / OpenAI / Local Evidence Engine)"]
    AI --> Guard["Deterministic Quote Verifier & Scoring Rubric"]
    Guard --> DB[("PostgreSQL (Supabase) via Prisma ORM")]
```

---

## Key Features & Routes

- **`/` — Overview & Analytics Dashboard**: Live average match score, pipeline conversion funnel, top missing requirements across target roles, and recent reports.
- **`/login` — Instant Demo Sandbox & Email Auth**: 1-click **Alex Morgan** demo candidate sign-in (with pre-seeded resumes & Stripe/Linear jobs) or create your own workspace.
- **`/resumes` — Resume Vault**: Drag-and-drop PDF/TXT upload (5MB validation, page boundary `[Page N]` preservation, scanned-PDF detection), manual paste fallback, and editable pre-save review.
- **`/jobs` — Target Job Library**: Extracts hard vs. preferred requirements, detects seniority, and normalizes tech aliases (`JS` → `JavaScript`, `TS` → `TypeScript`, `K8s` → `Kubernetes`, `Postgres` → `PostgreSQL`).
- **`/analyze` & `/analysis/[id]` — Showcase Match Report**:
  - Animated 4-stage matching choreography
  - Radial rubric score gauge + category sub-bars
  - Filterable Requirement-to-Evidence Matrix (`All`, `Must-Have`, `Preferred`, `Verified`, `Gaps`)
  - Side-by-side **Before vs. After** bullet rewrites with `Accept` / `Reject` / `Copy` workflow
- **`/tracker` — Kanban Application Tracker**: Move applications across `Saved`, `Applied`, `Interview`, `Offer`, and `Rejected`, filter by score/company, and save interview notes.
- **`/tailor` — Fact-Locked Tailoring Studio & ATS PDF Export**: Toggle bullets, reorder sections, adopt verified rewrites, undo to original, and export a clean, selectable **ATS-compliant PDF** or `.txt`.
- **`/settings` — Privacy & Data Controls**: View stored record counts and permanently delete resumes or your entire account.

---

## Local Setup

```bash
cd matchcraft

# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Add your PostgreSQL DATABASE_URL & DIRECT_URL (e.g., Supabase or local Docker Postgres)

# 3. Push Prisma schema & seed demo candidate data
npx prisma db push
npm run db:seed

# 4. Run unit tests & start dev server
npm test
npm run dev
```

Open **`http://localhost:3000`** in your browser.
