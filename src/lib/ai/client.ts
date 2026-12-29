import { env } from "@/lib/env";
import {
  AIAnalysisPayloadSchema,
  type AIAnalysisPayload,
} from "@/lib/ai/schemas";
import {
  ANTI_HALLUCINATION_SYSTEM_PROMPT,
  buildMatchUserPrompt,
} from "@/lib/ai/prompts";
import { runLocalEvidenceEngine } from "@/lib/ai/mock-engine";
import { parseJobDescription } from "@/lib/engine/job-parser";

export interface RunMatcherInput {
  resumeText: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  hardRequirements?: string[];
  preferredRequirements?: string[];
}

export async function generateValidatedMatchPayload(
  input: RunMatcherInput
): Promise<{ payload: AIAnalysisPayload; providerUsed: string }> {
  const parsedJob = parseJobDescription(input.jobDescription);
  const hardRequirements =
    input.hardRequirements && input.hardRequirements.length > 0
      ? input.hardRequirements
      : parsedJob.hardRequirements;
  const preferredRequirements =
    input.preferredRequirements && input.preferredRequirements.length > 0
      ? input.preferredRequirements
      : parsedJob.preferred;

  const provider = env.AI_PROVIDER;

  // 1. Live Gemini Provider (when configured)
  if (provider === "gemini" && env.GEMINI_API_KEY) {
    try {
      const prompt = buildMatchUserPrompt({
        resumeText: input.resumeText,
        jobTitle: input.jobTitle,
        company: input.company,
        jobDescription: input.jobDescription,
        hardRequirements,
        preferredRequirements,
      });

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: ANTI_HALLUCINATION_SYSTEM_PROMPT }],
            },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: "application/json",
            },
          }),
          signal: AbortSignal.timeout(25000),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const rawText =
          json?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        const validated = AIAnalysisPayloadSchema.safeParse(
          JSON.parse(rawText)
        );
        if (validated.success) {
          return { payload: validated.data, providerUsed: "gemini" };
        }
      }
    } catch (err) {
      console.warn("Gemini call failed, falling back to local engine:", err);
    }
  }

  // 2. Live OpenAI Provider (when configured)
  if (provider === "openai" && env.OPENAI_API_KEY) {
    try {
      const prompt = buildMatchUserPrompt({
        resumeText: input.resumeText,
        jobTitle: input.jobTitle,
        company: input.company,
        jobDescription: input.jobDescription,
        hardRequirements,
        preferredRequirements,
      });

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: ANTI_HALLUCINATION_SYSTEM_PROMPT },
            { role: "user", content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (res.ok) {
        const json = await res.json();
        const rawText = json?.choices?.[0]?.message?.content || "{}";
        const validated = AIAnalysisPayloadSchema.safeParse(
          JSON.parse(rawText)
        );
        if (validated.success) {
          return { payload: validated.data, providerUsed: "openai" };
        }
      }
    } catch (err) {
      console.warn("OpenAI call failed, falling back to local engine:", err);
    }
  }

  // 3. Deterministic Local / Mock Evidence Engine (Zero API cost, 100% verbatim citations)
  const localPayload = runLocalEvidenceEngine({
    resumeText: input.resumeText,
    jobTitle: input.jobTitle,
    company: input.company,
    jobDescription: input.jobDescription,
    hardRequirements,
    preferredRequirements,
  });

  return {
    payload: AIAnalysisPayloadSchema.parse(localPayload),
    providerUsed: "mock",
  };
}
