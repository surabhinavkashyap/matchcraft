import { annotateAliases, extractCanonicalSkills } from "./normalizer";

export interface ParsedJobRequirements {
  hardRequirements: string[];
  preferred: string[];
  responsibilities: string[];
  keywords: string[];
  seniority: string;
}

const PREFERRED_HEADER_RE =
  /^(preferred|nice to have|nice-to-have|bonus|desired|optional|plus)/i;
const REQUIRED_HEADER_RE =
  /^(requirements|hard requirements|required|qualifications|minimum qualifications|what we're looking for|must have|must-have|who you are)/i;
const RESPONSIBILITY_HEADER_RE =
  /^(responsibilities|what you'll do|what you will do|role|the role|duties|impact)/i;

export function parseJobDescription(rawDescription: string): ParsedJobRequirements {
  const normalized = rawDescription.replace(/\r\n/g, "\n").trim();
  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const hardRequirements: string[] = [];
  const preferred: string[] = [];
  const responsibilities: string[] = [];

  let bucket: "required" | "preferred" | "responsibilities" = "required";

  for (const line of lines) {
    // Inline header with content, e.g. "Preferred: Go, Kubernetes"
    const inline = line.match(/^([A-Za-z' -]{3,40}):\s*(.+)$/);
    if (inline) {
      const header = inline[1].trim();
      const content = annotateAliases(inline[2].trim());
      if (PREFERRED_HEADER_RE.test(header)) {
        bucket = "preferred";
        if (content.length >= 2) preferred.push(content);
        continue;
      }
      if (REQUIRED_HEADER_RE.test(header)) {
        bucket = "required";
        if (content.length >= 2) hardRequirements.push(content);
        continue;
      }
      if (RESPONSIBILITY_HEADER_RE.test(header)) {
        bucket = "responsibilities";
        if (content.length >= 2) responsibilities.push(content);
        continue;
      }
    }

    const cleanHeader = line.replace(/[:\-—]+$/, "").trim();

    if (cleanHeader.length < 55) {
      if (PREFERRED_HEADER_RE.test(cleanHeader)) {
        bucket = "preferred";
        continue;
      }
      if (REQUIRED_HEADER_RE.test(cleanHeader)) {
        bucket = "required";
        continue;
      }
      if (RESPONSIBILITY_HEADER_RE.test(cleanHeader)) {
        bucket = "responsibilities";
        continue;
      }
    }

    const isBullet = /^[-*•·]|\d+[.)]/.test(line);
    const cleanedBullet = annotateAliases(
      line.replace(/^([-*•·]|\d+[.)])\s*/, "").trim()
    );

    // Bullets can be short (e.g. "- Kubernetes"); free-text lines need more substance
    if (cleanedBullet.length < (isBullet ? 2 : 12)) continue;

    if (isBullet) {
      if (/\b(nice to have|preferred|bonus|plus)\b/i.test(cleanedBullet)) {
        preferred.push(cleanedBullet);
      } else if (bucket === "preferred") {
        preferred.push(cleanedBullet);
      } else if (bucket === "responsibilities") {
        responsibilities.push(cleanedBullet);
      } else {
        hardRequirements.push(cleanedBullet);
      }
    } else if (cleanedBullet.length > 25 && cleanedBullet.length < 220) {
      // Handle paragraph-style JDs without bullet markers
      if (
        /\b(requires|must have|experience with|proficiency in|years of|familiarity with)\b/i.test(
          cleanedBullet
        )
      ) {
        if (bucket === "preferred" || /\b(familiarity|bonus|preferred)\b/i.test(cleanedBullet)) {
          preferred.push(cleanedBullet);
        } else {
          hardRequirements.push(cleanedBullet);
        }
      }
    }
  }

  const canonicalTerms = extractCanonicalSkills(normalized);
  const keywords = canonicalTerms.map((t) => t.canonical);

  // Fallback: if JD was a short single paragraph with no bullets, synthesize testable requirements from skills/sentences
  if (hardRequirements.length === 0) {
    const sentences = normalized
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 20 && s.length <= 220);

    for (const s of sentences.slice(0, 5)) {
      hardRequirements.push(annotateAliases(s));
    }

    if (hardRequirements.length === 0 && keywords.length > 0) {
      for (const kw of keywords.slice(0, 5)) {
        hardRequirements.push(`Production experience with ${kw}`);
      }
    }
  }

  let seniority = "Mid-Level";
  if (/\b(staff|principal|architect|distinguished)\b/i.test(normalized)) {
    seniority = "Staff / Principal";
  } else if (/\b(senior|sr\.?|lead|5\+\s*years|6\+\s*years|7\+\s*years)\b/i.test(normalized)) {
    seniority = "Senior";
  } else if (/\b(junior|entry[- ]level|intern|new grad|0-2 years)\b/i.test(normalized)) {
    seniority = "Junior / Entry";
  }

  return {
    hardRequirements: Array.from(new Set(hardRequirements)).slice(0, 10),
    preferred: Array.from(new Set(preferred)).slice(0, 6),
    responsibilities: Array.from(new Set(responsibilities)).slice(0, 6),
    keywords,
    seniority,
  };
}
