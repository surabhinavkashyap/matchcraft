export interface ParsedResumeSections {
    summary: string;
    experience: string[];
    skills: string[];
    education: string[];
    certifications: string[];
    wordCount: number;
    charCount: number;
}

const SECTION_HEADERS: Record<
    keyof Omit<ParsedResumeSections, "wordCount" | "charCount">,
    RegExp
> = {
    summary: /^(summary|professional summary|profile|about|objective)$/i,
    experience:
        /^(experience|work experience|employment|professional experience|work history|projects)$/i,
    skills:
        /^(skills|technical skills|core competencies|technologies|tech stack)$/i,
    education: /^(education|academic background|academics)$/i,
    certifications: /^(certifications|certificates|licenses|awards)$/i,
};

const KNOWN_TECH_SKILLS = [
    "TypeScript", "JavaScript", "React", "Next.js", "Node.js", "Python", "Go",
    "Java", "C++", "Rust", "SQL", "PostgreSQL", "MongoDB", "MySQL", "Redis",
    "Prisma", "GraphQL", "REST", "Docker", "Kubernetes", "AWS", "GCP", "Azure",
    "Tailwind CSS", "HTML", "CSS", "Git", "CI/CD", "Linux", "Express",
];

export function parseResumeSections(rawText: string): ParsedResumeSections {
    const normalized = rawText.replace(/\r\n/g, "\n").trim();
    const lines = normalized.split("\n").map((l) => l.trim());

    const sections: Omit<ParsedResumeSections, "wordCount" | "charCount"> = {
        summary: "",
        experience: [],
        skills: [],
        education: [],
        certifications: [],
    };

    let currentSection: keyof typeof sections | null = null;

    for (const line of lines) {
        if (!line) continue;

        // Strip trailing colons/dashes so "EXPERIENCE:" matches "experience"
        const cleanHeader = line.replace(/[:\-—]+$/, "").trim();

        let matchedHeader = false;
        if (cleanHeader.length < 40) {
            for (const [secKey, regex] of Object.entries(SECTION_HEADERS)) {
                if (regex.test(cleanHeader)) {
                    currentSection = secKey as keyof typeof sections;
                    matchedHeader = true;
                    break;
                }
            }
        }

        if (matchedHeader) continue;

        if (currentSection === "summary") {
            sections.summary += (sections.summary ? " " : "") + line;
        } else if (currentSection === "experience") {
            sections.experience.push(line);
        } else if (currentSection === "skills") {
            const splitSkills = line
                .replace(/^[^:]+:\s*/, "")
                .split(/[,|•·]/)
                .map((s) => s.trim())
                .filter((s) => s.length > 1 && s.length < 35);
            sections.skills.push(...splitSkills);
        } else if (currentSection === "education") {
            sections.education.push(line);
        } else if (currentSection === "certifications") {
            sections.certifications.push(line);
        }
    }

    // Fallback: detect known tech skills if no explicit SKILLS header existed
    if (sections.skills.length === 0) {
        for (const skill of KNOWN_TECH_SKILLS) {
            const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            if (new RegExp(`\\b${escaped}\\b`, "i").test(normalized)) {
                sections.skills.push(skill);
            }
        }
    }

    sections.skills = Array.from(new Set(sections.skills));

    if (!sections.summary && lines.length > 2) {
        sections.summary = lines.slice(1, 4).join(" ").slice(0, 350);
    }

    const wordCount = normalized ? normalized.split(/\s+/).length : 0;

    return {
        ...sections,
        wordCount,
        charCount: normalized.length,
    };
}