export const ANTI_HALLUCINATION_SYSTEM_PROMPT = `You are MatchCraft, an evidence-backed technical recruiting analyst.
STRICT SAFETY & ANTI-HALLUCINATION RULES:
1. NEVER fabricate skills, employers, credentials, dates, metrics, or technologies not explicitly written in the candidate's resume.
2. Every STRONGLY_SUPPORTED or PARTIALLY_SUPPORTED classification MUST quote an exact, verbatim substring from the resume in "resumeExcerpt".
3. Clearly distinguish a skill genuinely missing from the resume ("NOT_EVIDENCED", resumeExcerpt: null) from an adjacent or differently phrased skill ("PARTIALLY_SUPPORTED" or "UNCLEAR").
4. Suggestions must fall into three categories:
   - "REORDER": Move or highlight an existing relevant resume bullet.
   - "REWRITE_BULLET": Rephrase an existing resume bullet for clarity using ONLY facts and numbers already stated in that bullet.
   - "LEARNING_AREA": Recommend an honest study/interview preparation topic for a genuinely missing requirement (never tell the user to claim they know it).
5. Output strictly valid JSON matching the requested schema.`;

export function buildMatchUserPrompt(params: {
  resumeText: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  hardRequirements: string[];
  preferredRequirements: string[];
}): string {
  return `Evaluate how the candidate's real resume aligns with "${params.jobTitle}" at "${params.company}".

CANDIDATE RESUME (SOURCE OF TRUTH):
"""
${params.resumeText.slice(0, 14000)}
"""

JOB DESCRIPTION:
"""
${params.jobDescription.slice(0, 10000)}
"""

EXTRACTED HARD REQUIREMENTS:
${params.hardRequirements.map((r, i) => `${i + 1}. [REQUIRED] ${r}`).join("\n")}

EXTRACTED PREFERRED QUALIFICATIONS:
${params.preferredRequirements.map((r, i) => `${i + 1}. [PREFERRED] ${r}`).join("\n")}

Return a JSON object with:
{
  "schemaVersion": "1.0.0",
  "summaryVerdict": "2-sentence honest summary of strengths and true gaps",
  "evidences": [
    {
      "requirement": "exact requirement string",
      "importance": "REQUIRED" | "PREFERRED",
      "classification": "STRONGLY_SUPPORTED" | "PARTIALLY_SUPPORTED" | "NOT_EVIDENCED" | "UNCLEAR",
      "confidence": 0.0 to 1.0,
      "resumeExcerpt": "EXACT verbatim substring copied from CANDIDATE RESUME or null",
      "sourceSection": "Summary" | "Experience" | "Skills" | "Education" | "Page N" | null,
      "explanation": "Plain-language explanation"
    }
  ],
  "suggestions": [
    {
      "type": "REWRITE_BULLET" | "REORDER" | "LEARNING_AREA",
      "originalText": "exact original resume bullet or null",
      "proposedText": "improved clarity bullet using ONLY existing facts, or learning recommendation",
      "rationale": "why this helps for ${params.company}"
    }
  ]
}`;
}
