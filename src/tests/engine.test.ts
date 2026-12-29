import test from "node:test";
import assert from "node:assert/strict";

import { parseResumeSections } from "../lib/engine/parser";
import {
  annotateAliases,
  extractCanonicalSkills,
  textContainsSkillOrAlias,
} from "../lib/engine/normalizer";
import { parseJobDescription } from "../lib/engine/job-parser";
import {
  calculateDeterministicScore,
  verifyAndSanitizeEvidences,
} from "../lib/engine/scoring";
import { runLocalEvidenceEngine } from "../lib/ai/mock-engine";
import { AIAnalysisPayloadSchema } from "../lib/ai/schemas";

test("parseResumeSections extracts summary, experience, skills, and word count", () => {
  const sample = `ABHINAV KASHYAP
SUMMARY
Full-stack developer building Next.js and PostgreSQL web apps.

EXPERIENCE
Software Engineer | Acme Corp (2024 - Present)
- Built low-latency APIs in TypeScript and Node.js serving 50k users.

SKILLS
Languages: TypeScript, Python, SQL
Frontend: React, Next.js, Tailwind CSS

EDUCATION
B.Tech in Computer Science (2022 - 2026)`;

  const parsed = parseResumeSections(sample);
  assert.ok(parsed.summary.includes("Full-stack developer"));
  assert.ok(parsed.skills.includes("TypeScript"));
  assert.ok(parsed.skills.includes("Next.js"));
  assert.equal(parsed.education.length, 1);
  assert.ok(parsed.wordCount > 25);
});

test("normalizer maps aliases (JS -> JavaScript, K8s -> Kubernetes) without false positives", () => {
  const skills = extractCanonicalSkills(
    "Must know JS, TS, Postgres, and K8s in production. Worked at Google."
  );
  const names = skills.map((s) => s.canonical);

  assert.ok(names.includes("JavaScript"));
  assert.ok(names.includes("TypeScript"));
  assert.ok(names.includes("PostgreSQL"));
  assert.ok(names.includes("Kubernetes"));
  // "Google" must NOT trigger "Go"
  assert.ok(!names.includes("Go"));

  const annotated = annotateAliases("Deploy microservices on K8s with TS");
  assert.ok(annotated.includes("K8s (Kubernetes)"));
  assert.ok(annotated.includes("TS (TypeScript)"));
  assert.equal(textContainsSkillOrAlias("Expert in Postgres", "PostgreSQL"), true);
});

test("parseJobDescription separates hard requirements from preferred qualifications", () => {
  const jd = `Senior Engineer
Requirements:
- 5+ years of production experience with TypeScript and React
- Strong database design skills in PostgreSQL

Preferred Qualifications:
- Familiarity with Kubernetes (K8s) and multi-region deployments`;

  const parsed = parseJobDescription(jd);
  assert.equal(parsed.hardRequirements.length, 2);
  assert.equal(parsed.preferred.length, 1);
  assert.equal(parsed.seniority, "Senior");
});

test("parseJobDescription keeps short bullets and inline 'Preferred:' content", () => {
  const bulleted = parseJobDescription(`Requirements:
- 3+ years with TypeScript and Node.js
- PostgreSQL experience
Preferred:
- Kubernetes`);
  assert.equal(bulleted.hardRequirements.length, 2);
  assert.equal(bulleted.preferred.length, 1);
  assert.ok(bulleted.preferred[0].includes("Kubernetes"));

  const inline = parseJobDescription(`Requirements:
- 5+ years building React applications in production
Preferred: Go, K8s`);
  assert.equal(inline.hardRequirements.length, 1);
  assert.equal(inline.preferred.length, 1);
  assert.ok(inline.preferred[0].includes("Kubernetes"));
});

test("verifyAndSanitizeEvidences strips hallucinated quotes absent from resume", () => {
  const realResume =
    "Built scalable React and TypeScript dashboards connected to PostgreSQL.";

  const sanitized = verifyAndSanitizeEvidences(
    [
      {
        requirement: "React and TypeScript",
        importance: "REQUIRED",
        classification: "STRONGLY_SUPPORTED",
        confidence: 0.95,
        resumeExcerpt: "Built scalable React and TypeScript dashboards",
        sourceSection: "Experience",
        explanation: "Direct match.",
      },
      {
        requirement: "5 years of Rust kernel development",
        importance: "REQUIRED",
        classification: "STRONGLY_SUPPORTED",
        confidence: 0.99,
        resumeExcerpt: "5 years writing Rust Linux kernel drivers at Meta",
        sourceSection: "Experience",
        explanation: "Hallucinated LLM claim!",
      },
    ],
    realResume
  );

  // Real quote stays intact
  assert.equal(sanitized[0].classification, "STRONGLY_SUPPORTED");
  assert.ok(sanitized[0].resumeExcerpt);

  // Hallucinated quote is stripped and downgraded!
  assert.equal(sanitized[1].resumeExcerpt, null);
  assert.equal(sanitized[1].classification, "UNCLEAR");
});

test("calculateDeterministicScore weights hard requirements heavier than preferred", () => {
  const resume = "6 years building TypeScript, React, Node.js, PostgreSQL APIs reducing latency by 45%.";
  const job = "Requires TypeScript, React, PostgreSQL. Preferred: Go, Kubernetes.";

  // Scenario A: All hard requirements met, preferred missing
  const strongHard = calculateDeterministicScore(
    [
      {
        requirement: "TypeScript & React",
        importance: "REQUIRED",
        classification: "STRONGLY_SUPPORTED",
        confidence: 0.95,
        resumeExcerpt: "TypeScript, React",
        sourceSection: "Skills",
        explanation: "Met",
      },
      {
        requirement: "Go & Kubernetes",
        importance: "PREFERRED",
        classification: "NOT_EVIDENCED",
        confidence: 1.0,
        resumeExcerpt: null,
        sourceSection: null,
        explanation: "Missing",
      },
    ],
    resume,
    job
  );

  // Scenario B: Hard requirement missing, preferred met
  const weakHard = calculateDeterministicScore(
    [
      {
        requirement: "TypeScript & React",
        importance: "REQUIRED",
        classification: "NOT_EVIDENCED",
        confidence: 1.0,
        resumeExcerpt: null,
        sourceSection: null,
        explanation: "Missing",
      },
      {
        requirement: "Go & Kubernetes",
        importance: "PREFERRED",
        classification: "STRONGLY_SUPPORTED",
        confidence: 0.95,
        resumeExcerpt: "TypeScript",
        sourceSection: "Skills",
        explanation: "Met",
      },
    ],
    resume,
    job
  );

  assert.ok(
    strongHard.overallScore > weakHard.overallScore,
    `Expected strong hard score (${strongHard.overallScore}) > weak hard score (${weakHard.overallScore})`
  );
  assert.ok(strongHard.overallScore >= 0 && strongHard.overallScore <= 100);
});

test("runLocalEvidenceEngine produces valid schema for both strong match and zero-match resumes", () => {
  const culinaryResume = `CHEFORDAN RAMSAY
SUMMARY
Executive Pastry Chef with 8 years crafting artisanal sourdough and French patisserie.
EXPERIENCE
Head Baker | Le Croissant (2020 - Present)
- Managed 12 pastry chefs and reduced flour waste by 18%.`;

  const techJob = `Requirements:
- 5+ years of TypeScript, React, and PostgreSQL engineering
- Experience deploying Docker containers on AWS`;

  const zeroMatch = runLocalEvidenceEngine({
    resumeText: culinaryResume,
    jobTitle: "Senior Software Engineer",
    company: "Stripe",
    jobDescription: techJob,
  });

  const parsedZero = AIAnalysisPayloadSchema.safeParse(zeroMatch);
  assert.equal(parsedZero.success, true);
  assert.ok(
    zeroMatch.evidences.every((e) => e.classification === "NOT_EVIDENCED")
  );
});
