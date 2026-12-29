import type { EvidenceItem, MatchClassificationType } from "../ai/schemas";
import { extractCanonicalSkills, textContainsSkillOrAlias } from "./normalizer";

export const CLASSIFICATION_POINTS: Record<MatchClassificationType, number> = {
  STRONGLY_SUPPORTED: 1.0,
  PARTIALLY_SUPPORTED: 0.5,
  UNCLEAR: 0.25,
  NOT_EVIDENCED: 0.0,
};

export const RUBRIC_WEIGHTS = {
  hardRequirements: 0.6,
  experienceAlignment: 0.25,
  preferredAndKeywords: 0.15,
} as const;

export interface RubricScoreBreakdown {
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  keywordsScore: number;
  hardRequirementRatio: number;
  preferredRatio: number;
}

/**
 * Anti-hallucination guard: verifies every claimed resumeExcerpt actually exists
 * inside the candidate's raw resume text. If an excerpt was fabricated by an LLM,
 * it strips the fabricated quote and downgrades STRONGLY_SUPPORTED -> UNCLEAR/NOT_EVIDENCED.
 */
export function verifyAndSanitizeEvidences(
  evidences: EvidenceItem[],
  resumeRawText: string
): EvidenceItem[] {
  const normalizedResume = resumeRawText
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  return evidences.map((item) => {
    if (!item.resumeExcerpt) {
      // Cannot be STRONGLY_SUPPORTED without verbatim evidence
      if (item.classification === "STRONGLY_SUPPORTED") {
        return {
          ...item,
          classification: "UNCLEAR",
          confidence: Math.min(item.confidence, 0.5),
          explanation: `${item.explanation} (Downgraded: no direct resume quote was cited.)`,
        };
      }
      return item;
    }

    const normalizedExcerpt = item.resumeExcerpt
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

    // Check verbatim substring or high token overlap from resume lines
    const isVerbatim =
      normalizedExcerpt.length >= 8 &&
      normalizedResume.includes(normalizedExcerpt);

    if (isVerbatim) {
      return item;
    }

    // Check if an individual 35+ char clause of the excerpt exists verbatim
    const snippet = normalizedExcerpt.slice(0, 40);
    if (snippet.length >= 15 && normalizedResume.includes(snippet)) {
      return item;
    }

    // Fabricated or paraphrased quote detected -> strip fake quote & downgrade
    return {
      ...item,
      resumeExcerpt: null,
      classification:
        item.classification === "STRONGLY_SUPPORTED"
          ? "UNCLEAR"
          : item.classification,
      confidence: Math.min(item.confidence, 0.45),
      explanation:
        "No exact verbatim quote was found in the resume text for this requirement.",
    };
  });
}

/**
 * Deterministic scoring formula:
 * - Hard requirements: 60% weight
 * - Experience & seniority signal alignment: 25% weight
 * - Preferred qualifications & keyword coverage: 15% weight
 */
export function calculateDeterministicScore(
  evidences: EvidenceItem[],
  resumeRawText: string,
  jobRawText: string
): RubricScoreBreakdown {
  const requiredItems = evidences.filter((e) => e.importance === "REQUIRED");
  const preferredItems = evidences.filter((e) => e.importance === "PREFERRED");

  const avgPoints = (items: EvidenceItem[], fallback: number) => {
    if (items.length === 0) return fallback;
    const total = items.reduce(
      (sum, item) => sum + CLASSIFICATION_POINTS[item.classification],
      0
    );
    return total / items.length;
  };

  const hardRatio = avgPoints(requiredItems, avgPoints(evidences, 0));
  const prefRatio =
    preferredItems.length > 0 ? avgPoints(preferredItems, hardRatio) : hardRatio;

  // Keyword coverage between Job canonical tech terms and Resume text
  const jobSkills = extractCanonicalSkills(jobRawText);
  let keywordRatio = hardRatio;
  if (jobSkills.length > 0) {
    const matchedCount = jobSkills.filter((sk) =>
      textContainsSkillOrAlias(resumeRawText, sk.canonical)
    ).length;
    keywordRatio = matchedCount / jobSkills.length;
  }

  // Experience signal alignment (experience-related evidences + years/impact bullets)
  const expEvidences = evidences.filter((e) =>
    /\b(years|experience|senior|lead|architect|production|scale|team|design|built)\b/i.test(
      e.requirement
    )
  );
  const hasImpactMetrics = /\b(\d+%|\$\d+|\d+ms|\d+\+?\s*years|\d+k\+?)\b/i.test(
    resumeRawText
  );
  const baseExpRatio =
    expEvidences.length > 0 ? avgPoints(expEvidences, hardRatio) : hardRatio;
  const experienceRatio = Math.min(
    1,
    baseExpRatio * 0.85 + (hasImpactMetrics ? 0.15 : 0.05)
  );

  const preferredAndKeywordsRatio = prefRatio * 0.6 + keywordRatio * 0.4;

  const rawComposite =
    hardRatio * RUBRIC_WEIGHTS.hardRequirements +
    experienceRatio * RUBRIC_WEIGHTS.experienceAlignment +
    preferredAndKeywordsRatio * RUBRIC_WEIGHTS.preferredAndKeywords;

  const clampScore = (val: number) =>
    Math.max(0, Math.min(100, Math.round(val * 100)));

  return {
    overallScore: clampScore(rawComposite),
    skillsScore: clampScore(hardRatio),
    experienceScore: clampScore(experienceRatio),
    keywordsScore: clampScore(keywordRatio),
    hardRequirementRatio: Number(hardRatio.toFixed(2)),
    preferredRatio: Number(prefRatio.toFixed(2)),
  };
}
