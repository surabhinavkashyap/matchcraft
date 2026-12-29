import { z } from "zod";

export const ANALYSIS_SCHEMA_VERSION = "1.0.0";

export const MatchClassificationSchema = z.enum([
  "STRONGLY_SUPPORTED",
  "PARTIALLY_SUPPORTED",
  "NOT_EVIDENCED",
  "UNCLEAR",
]);

export type MatchClassificationType = z.infer<typeof MatchClassificationSchema>;

export const EvidenceItemSchema = z.object({
  requirement: z.string().min(2),
  importance: z.enum(["REQUIRED", "PREFERRED"]).default("REQUIRED"),
  classification: MatchClassificationSchema,
  confidence: z.number().min(0).max(1).default(0.9),
  resumeExcerpt: z.string().nullable(),
  sourceSection: z.string().nullable(),
  explanation: z.string().min(5),
});

export type EvidenceItem = z.infer<typeof EvidenceItemSchema>;

export const SuggestionItemSchema = z.object({
  type: z.enum(["REORDER", "REWRITE_BULLET", "LEARNING_AREA"]),
  originalText: z.string().nullable(),
  proposedText: z.string().min(5),
  rationale: z.string().min(5),
});

export type SuggestionItem = z.infer<typeof SuggestionItemSchema>;

export const AIAnalysisPayloadSchema = z.object({
  schemaVersion: z.string().default(ANALYSIS_SCHEMA_VERSION),
  summaryVerdict: z.string().min(10),
  evidences: z.array(EvidenceItemSchema).min(1),
  suggestions: z.array(SuggestionItemSchema),
});

export type AIAnalysisPayload = z.infer<typeof AIAnalysisPayloadSchema>;
