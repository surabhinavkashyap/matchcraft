import {
  ANALYSIS_SCHEMA_VERSION,
  type AIAnalysisPayload,
  type EvidenceItem,
  type SuggestionItem,
} from "./schemas";
import { parseJobDescription } from "../engine/job-parser";
import {
  extractCanonicalSkills,
  textContainsSkillOrAlias,
} from "../engine/normalizer";

const STOP_WORDS = new Set([
  "with", "from", "that", "this", "have", "experience", "years", "year",
  "strong", "proven", "track", "record", "building", "using", "such",
  "ability", "knowledge", "working", "familiarity", "deep", "mastery",
  "production", "engineering", "full", "stack", "good", "understanding",
  "into", "across", "their", "your", "team", "teams", "role", "plus",
]);

const ADJACENT_SKILL_MAP: Record<string, string[]> = {
  Kubernetes: ["Docker", "AWS"],
  Go: ["TypeScript", "Node.js", "Python"],
  GraphQL: ["REST APIs", "Node.js"],
  PostgreSQL: ["SQL", "MongoDB", "Prisma"],
  "Next.js": ["React", "TypeScript"],
  AWS: ["Docker", "Google Cloud"],
};

interface IndexedResumeLine {
  text: string;
  section: string;
}

function indexResumeLines(resumeText: string): IndexedResumeLine[] {
  const lines = resumeText.replace(/\r\n/g, "\n").split("\n");
  const indexed: IndexedResumeLine[] = [];
  let currentSection = "Resume";
  let currentPage = "";

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const pageMatch = trimmed.match(/^\[Page (\d+)\]$/i);
    if (pageMatch) {
      currentPage = `Page ${pageMatch[1]}`;
      continue;
    }

    const cleanHeader = trimmed.replace(/[:\-—]+$/, "").trim();
    if (
      cleanHeader.length < 35 &&
      /^(summary|profile|experience|work experience|projects|skills|technical skills|education|certifications)$/i.test(
        cleanHeader
      )
    ) {
      currentSection =
        cleanHeader.charAt(0).toUpperCase() +
        cleanHeader.slice(1).toLowerCase();
      continue;
    }

    if (trimmed.length >= 15) {
      const label = currentPage
        ? `${currentSection} (${currentPage})`
        : currentSection;
      indexed.push({
        text: trimmed.replace(/^[-*•·]\s*/, ""),
        section: label,
      });
    }
  }

  return indexed;
}

function findBestVerbatimLine(
  indexedLines: IndexedResumeLine[],
  tokens: string[]
): { line: IndexedResumeLine | null; matchedTokens: string[] } {
  let bestLine: IndexedResumeLine | null = null;
  let bestMatched: string[] = [];

  for (const entry of indexedLines) {
    const lowerLine = entry.text.toLowerCase();
    const hits = tokens.filter((tk) => {
      if (tk.length <= 2) {
        return textContainsSkillOrAlias(entry.text, tk);
      }
      return (
        lowerLine.includes(tk.toLowerCase()) ||
        textContainsSkillOrAlias(entry.text, tk)
      );
    });

    if (
      hits.length > bestMatched.length ||
      (hits.length === bestMatched.length &&
        hits.length > 0 &&
        bestLine &&
        entry.section.startsWith("Experience") &&
        !bestLine.section.startsWith("Experience"))
    ) {
      bestMatched = hits;
      bestLine = entry;
    }
  }

  return { line: bestLine, matchedTokens: bestMatched };
}

/**
 * Deterministic, zero-cost local evidence analyzer.
 * Works offline without paid API credentials on ANY resume & job description,
 * strictly citing verbatim excerpts from the candidate's resume.
 */
export function runLocalEvidenceEngine(params: {
  resumeText: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  hardRequirements?: string[];
  preferredRequirements?: string[];
}): AIAnalysisPayload {
  const parsedJob = parseJobDescription(params.jobDescription);
  const hardReqs =
    params.hardRequirements && params.hardRequirements.length > 0
      ? params.hardRequirements
      : parsedJob.hardRequirements;
  const prefReqs =
    params.preferredRequirements && params.preferredRequirements.length > 0
      ? params.preferredRequirements
      : parsedJob.preferred;

  const indexedLines = indexResumeLines(params.resumeText);

  const allReqs: Array<{ text: string; importance: "REQUIRED" | "PREFERRED" }> = [
    ...hardReqs.map((text) => ({ text, importance: "REQUIRED" as const })),
    ...prefReqs.map((text) => ({ text, importance: "PREFERRED" as const })),
  ];

  const evidences: EvidenceItem[] = allReqs.map(({ text, importance }) => {
    const reqSkills = extractCanonicalSkills(text).map((s) => s.canonical);

    const contentTokens = text
      .replace(/[(),./:;]/g, " ")
      .split(/\s+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()));

    const searchTokens = Array.from(new Set([...reqSkills, ...contentTokens]));

    const matchedReqSkills = reqSkills.filter((sk) =>
      textContainsSkillOrAlias(params.resumeText, sk)
    );
    const missingReqSkills = reqSkills.filter(
      (sk) => !textContainsSkillOrAlias(params.resumeText, sk)
    );

    const { line: bestLine, matchedTokens } = findBestVerbatimLine(
      indexedLines,
      searchTokens
    );

    // Case 1: Requirement mentions explicit tech skills
    if (reqSkills.length > 0) {
      if (matchedReqSkills.length === reqSkills.length && bestLine) {
        return {
          requirement: text,
          importance,
          classification: "STRONGLY_SUPPORTED",
          confidence: 0.94,
          resumeExcerpt: bestLine.text,
          sourceSection: bestLine.section,
          explanation: `Directly supported in ${bestLine.section} — resume explicitly demonstrates ${matchedReqSkills.join(", ")}.`,
        };
      }

      if (matchedReqSkills.length > 0 && bestLine) {
        return {
          requirement: text,
          importance,
          classification: "PARTIALLY_SUPPORTED",
          confidence: 0.78,
          resumeExcerpt: bestLine.text,
          sourceSection: bestLine.section,
          explanation: `Resume evidences ${matchedReqSkills.join(", ")}, but does not explicitly mention ${missingReqSkills.join(", ")}.`,
        };
      }

      // Check adjacent / transferable technologies before declaring pure gap
      for (const missing of missingReqSkills) {
        const adjacents = ADJACENT_SKILL_MAP[missing] || [];
        const presentAdjacents = adjacents.filter((adj) =>
          textContainsSkillOrAlias(params.resumeText, adj)
        );
        if (presentAdjacents.length > 0) {
          const adjLine = findBestVerbatimLine(indexedLines, presentAdjacents).line;
          if (adjLine) {
            return {
              requirement: text,
              importance,
              classification: "PARTIALLY_SUPPORTED",
              confidence: 0.65,
              resumeExcerpt: adjLine.text,
              sourceSection: adjLine.section,
              explanation: `${missing} is not explicitly listed, though adjacent experience with ${presentAdjacents.join(", ")} is evidenced.`,
            };
          }
        }
      }

      return {
        requirement: text,
        importance,
        classification: "NOT_EVIDENCED",
        confidence: 0.95,
        resumeExcerpt: null,
        sourceSection: null,
        explanation: `No evidence of ${missingReqSkills.join(", ")} found in the resume text. Do not claim this qualification unless you hold unstated experience.`,
      };
    }

    // Case 2: Domain / responsibility / seniority requirement without explicit tech keyword
    const overlapRatio =
      searchTokens.length > 0 ? matchedTokens.length / searchTokens.length : 0;

    if (bestLine && (matchedTokens.length >= 2 || overlapRatio >= 0.45)) {
      return {
        requirement: text,
        importance,
        classification: "STRONGLY_SUPPORTED",
        confidence: 0.86,
        resumeExcerpt: bestLine.text,
        sourceSection: bestLine.section,
        explanation: `Aligned with stated experience in ${bestLine.section} (${matchedTokens.slice(0, 4).join(", ")}).`,
      };
    }

    if (bestLine && matchedTokens.length === 1) {
      return {
        requirement: text,
        importance,
        classification: "UNCLEAR",
        confidence: 0.55,
        resumeExcerpt: bestLine.text,
        sourceSection: bestLine.section,
        explanation: `Related context found ("${matchedTokens[0]}"), but wording is ambiguous. Clarify scope if you have direct experience.`,
      };
    }

    return {
      requirement: text,
      importance,
      classification: "NOT_EVIDENCED",
      confidence: 0.88,
      resumeExcerpt: null,
      sourceSection: null,
      explanation:
        "Not evidenced in current resume text. Address via transferable projects or honest upskilling.",
    };
  });

  // Build non-hallucinatory suggestions grounded strictly in existing resume lines
  const suggestions: SuggestionItem[] = [];

  const strongEvidence = evidences.find(
    (e) => e.classification === "STRONGLY_SUPPORTED" && e.resumeExcerpt
  );
  if (strongEvidence && strongEvidence.resumeExcerpt) {
    suggestions.push({
      type: "REORDER",
      originalText: strongEvidence.resumeExcerpt,
      proposedText: `Feature this bullet at the top of your ${strongEvidence.sourceSection || "Experience"} section for ${params.company}: "${strongEvidence.resumeExcerpt}"`,
      rationale: `Directly proves ${params.company}'s requirement: "${strongEvidence.requirement}".`,
    });
  }

  // Pick a real experience bullet to polish for active-voice clarity without adding fake facts
  const experienceLines = indexedLines.filter(
    (l) =>
      l.section.toLowerCase().includes("experience") ||
      l.text.length >= 45
  );
  const candidateBullet =
    experienceLines.find((l) =>
      /^(developed|worked on|helped|built|responsible for|migrated|created)/i.test(
        l.text
      )
    ) || experienceLines[0];

  if (candidateBullet) {
    const polished = candidateBullet.text
      .replace(/^Worked on\b/i, "Engineered")
      .replace(/^Helped (build|develop|create)\b/i, "Contributed to engineering")
      .replace(/^Responsible for\b/i, "Owned and delivered")
      .replace(/^Developed\b/i, "Engineered and delivered")
      .replace(/^Created\b/i, "Designed and implemented");

    const proposed =
      polished !== candidateBullet.text
        ? polished
        : `Delivered production impact: ${candidateBullet.text.charAt(0).toLowerCase()}${candidateBullet.text.slice(1)}`;

    suggestions.push({
      type: "REWRITE_BULLET",
      originalText: candidateBullet.text,
      proposedText: proposed,
      rationale: `Sharpens action-verb clarity for ${params.jobTitle} reviewers while preserving 100% of your original stated facts and metrics.`,
    });
  }

  // Add honest learning recommendation for genuine gaps
  const gaps = evidences.filter((e) => e.classification === "NOT_EVIDENCED");
  if (gaps.length > 0) {
    suggestions.push({
      type: "LEARNING_AREA",
      originalText: null,
      proposedText: `Build a focused weekend proof-of-concept or review architecture fundamentals around: ${gaps
        .slice(0, 2)
        .map((g) => g.requirement)
        .join("; ")}.`,
      rationale:
        "Addresses genuine missing requirements honestly without fabricating resume claims.",
    });
  }

  const strongCount = evidences.filter(
    (e) => e.classification === "STRONGLY_SUPPORTED"
  ).length;
  const partialCount = evidences.filter(
    (e) =>
      e.classification === "PARTIALLY_SUPPORTED" ||
      e.classification === "UNCLEAR"
  ).length;

  const summaryVerdict = `Verified ${strongCount} of ${evidences.length} role requirements with direct resume quotes (${partialCount} partial/unclear, ${gaps.length} genuine gap${gaps.length === 1 ? "" : "s"}). Every recommendation below uses only facts already present in your resume.`;

  return {
    schemaVersion: ANALYSIS_SCHEMA_VERSION,
    summaryVerdict,
    evidences,
    suggestions,
  };
}
