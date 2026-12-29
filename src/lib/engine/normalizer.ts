export interface NormalizedTerm {
  original: string;
  canonical: string;
  aliases: string[];
}

export const TECH_ALIAS_MAP: Record<string, { canonical: string; aliases: string[] }> = {
  javascript: { canonical: "JavaScript", aliases: ["js", "javascript", "ecmascript", "es6"] },
  typescript: { canonical: "TypeScript", aliases: ["ts", "typescript"] },
  react: { canonical: "React", aliases: ["react", "reactjs", "react.js"] },
  nextjs: { canonical: "Next.js", aliases: ["next.js", "nextjs", "next js"] },
  nodejs: { canonical: "Node.js", aliases: ["node", "nodejs", "node.js"] },
  postgresql: { canonical: "PostgreSQL", aliases: ["postgres", "postgresql", "psql", "pg"] },
  kubernetes: { canonical: "Kubernetes", aliases: ["k8s", "kubernetes", "kube"] },
  aws: { canonical: "AWS", aliases: ["aws", "amazon web services"] },
  gcp: { canonical: "Google Cloud", aliases: ["gcp", "google cloud", "google cloud platform"] },
  docker: { canonical: "Docker", aliases: ["docker", "containers", "containerization"] },
  graphql: { canonical: "GraphQL", aliases: ["graphql", "gql"] },
  rest: { canonical: "REST APIs", aliases: ["rest", "restful", "rest api", "rest apis"] },
  tailwindcss: { canonical: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  python: { canonical: "Python", aliases: ["python", "py"] },
  golang: { canonical: "Go", aliases: ["golang", "go language"] },
  ruby: { canonical: "Ruby", aliases: ["ruby", "ruby on rails", "rails"] },
  redis: { canonical: "Redis", aliases: ["redis", "in-memory cache"] },
  prisma: { canonical: "Prisma", aliases: ["prisma", "prisma orm"] },
  mongodb: { canonical: "MongoDB", aliases: ["mongo", "mongodb", "mongoose"] },
  cicd: { canonical: "CI/CD", aliases: ["ci/cd", "github actions", "continuous integration"] },
  sql: { canonical: "SQL", aliases: ["sql", "relational database", "relational databases"] },
};

const SHORT_EXACT_TOKENS = new Set(["js", "ts", "go", "py", "pg"]);

function matchesAliasInText(text: string, alias: string): boolean {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (SHORT_EXACT_TOKENS.has(alias)) {
    return new RegExp(`(?:^|[^a-zA-Z0-9])${escaped}(?:$|[^a-zA-Z0-9])`, "i").test(text);
  }
  return new RegExp(`\\b${escaped}\\b`, "i").test(text);
}

/**
 * Extracts canonical technology keywords present in any block of text,
 * normalizing aliases like "JS" -> "JavaScript" and "K8s" -> "Kubernetes".
 */
export function extractCanonicalSkills(text: string): NormalizedTerm[] {
  const found: NormalizedTerm[] = [];

  for (const entry of Object.values(TECH_ALIAS_MAP)) {
    for (const alias of entry.aliases) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = SHORT_EXACT_TOKENS.has(alias)
        ? new RegExp(`(?:^|[^a-zA-Z0-9])(${escaped})(?:$|[^a-zA-Z0-9])`, "i")
        : new RegExp(`\\b(${escaped})\\b`, "i");
      const match = text.match(regex);
      if (match) {
        found.push({
          original: match[1],
          canonical: entry.canonical,
          aliases: entry.aliases,
        });
        break;
      }
    }
  }

  // Also explicitly check "Go" with case-sensitivity or clear tech context
  if (/\b(Go|Golang)\b/.test(text) && !found.some((f) => f.canonical === "Go")) {
    found.push({
      original: "Go",
      canonical: "Go",
      aliases: ["golang", "go"],
    });
  }

  return found;
}

/**
 * Normalizes standalone alias tokens inside a requirement string for display clarity,
 * e.g. "Experience with K8s and TS" -> "Experience with K8s (Kubernetes) and TS (TypeScript)"
 */
export function annotateAliases(phrase: string): string {
  let annotated = phrase;
  const quickPairs: Array<[RegExp, string]> = [
    [/\bK8s\b/gi, "K8s (Kubernetes)"],
    [/\bJS\b/g, "JS (JavaScript)"],
    [/\bTS\b/g, "TS (TypeScript)"],
    [/\bPostgres\b/gi, "Postgres (PostgreSQL)"],
  ];

  for (const [pattern, replacement] of quickPairs) {
    if (pattern.test(annotated)) {
      const targetWord = replacement.split("(")[1].replace(")", "");
      if (!new RegExp(targetWord, "i").test(annotated)) {
        annotated = annotated.replace(pattern, replacement);
      }
    }
  }
  return annotated;
}

export function textContainsSkillOrAlias(text: string, canonicalOrAlias: string): boolean {
  const lower = canonicalOrAlias.toLowerCase();
  for (const entry of Object.values(TECH_ALIAS_MAP)) {
    if (
      entry.canonical.toLowerCase() === lower ||
      entry.aliases.includes(lower)
    ) {
      return entry.aliases.some((a) => matchesAliasInText(text, a));
    }
  }
  if (lower === "go") {
    return /\b(Go|Golang)\b/.test(text);
  }
  return matchesAliasInText(text, lower);
}
