import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    console.log("🌱 Seeding MatchCraft database...");

    // 1. Upsert Demo Candidate User
    const user = await prisma.user.upsert({
        where: { email: "alex.morgan@matchcraft.dev" },
        update: {},
        create: {
            email: "alex.morgan@matchcraft.dev",
            name: "Alex Morgan",
            role: "Senior Full-Stack Engineer",
        },
    });

    // Clean existing demo records to keep seed idempotent
    await prisma.application.deleteMany({ where: { userId: user.id } });
    await prisma.resume.deleteMany({ where: { userId: user.id } });
    await prisma.job.deleteMany({ where: { userId: user.id } });

    // 2. Create 3 Realistic Resumes
    const fullStackResume = await prisma.resume.create({
        data: {
            userId: user.id,
            title: "Alex Morgan — Full-Stack & Distributed Systems",
            fileName: "Alex_Morgan_FullStack_2026.pdf",
            rawText: `ALEX MORGAN
Senior Full-Stack Engineer | San Francisco, CA | alex.morgan@matchcraft.dev

SUMMARY
Full-Stack Software Engineer with 6 years of experience building high-throughput web applications and payment workflows using TypeScript, React, Next.js, Node.js, and PostgreSQL.

EXPERIENCE
Senior Software Engineer | FinPay Technologies (2023 – Present)
- Architected idempotent checkout APIs in Node.js and TypeScript handling $40M+ in annual payment volume with 99.98% uptime.
- Optimized PostgreSQL queries and added Redis caching, reducing p95 API latency from 420ms to 95ms.
- Built real-time merchant analytics dashboard using React, Next.js App Router, and Tailwind CSS for 12,000+ active businesses.

Software Engineer | CloudScale IO (2020 – 2023)
- Developed multi-tenant SaaS billing webhooks and automated retry queues using BullMQ and AWS SQS.
- Migrated legacy React SPA to Next.js with strict TypeScript, cutting client bundle size by 34%.

SKILLS
Languages: TypeScript, JavaScript, SQL, Python
Frontend: React, Next.js, Tailwind CSS, HTML5, CSS3
Backend & Data: Node.js, PostgreSQL, Prisma, Redis, REST APIs, GraphQL
Infrastructure: AWS (S3, SQS, ECS), Docker, GitHub Actions, Vercel

EDUCATION
B.S. in Computer Science | University of California (2016 – 2020)`,
            parsedSections: {
                summary:
                    "Full-Stack Software Engineer with 6 years of experience building high-throughput web applications and payment workflows.",
                skills: [
                    "TypeScript",
                    "React",
                    "Next.js",
                    "Node.js",
                    "PostgreSQL",
                    "Prisma",
                    "Redis",
                    "AWS",
                    "Docker",
                ],
            },
        },
    });

    await prisma.resume.create({
        data: {
            userId: user.id,
            title: "Alex Morgan — Frontend & Design Systems",
            fileName: "Alex_Morgan_Frontend_2026.pdf",
            rawText: `ALEX MORGAN — Frontend Architecture Focus
6 years building accessible UI component libraries, design tokens, and interactive web apps with React, TypeScript, Next.js, and Tailwind CSS.`,
            parsedSections: {
                summary: "Frontend specialist focused on design systems and web performance.",
                skills: ["React", "TypeScript", "Next.js", "Tailwind CSS", "Accessibility"],
            },
        },
    });

    await prisma.resume.create({
        data: {
            userId: user.id,
            title: "Alex Morgan — Backend & API Platform",
            fileName: "Alex_Morgan_Backend_2026.pdf",
            rawText: `ALEX MORGAN — Backend & Infrastructure Focus
6 years designing distributed APIs, payment ledgers, PostgreSQL schemas, and asynchronous queues in Node.js, TypeScript, and AWS.`,
            parsedSections: {
                summary: "Backend engineer focused on financial APIs, PostgreSQL, and scalability.",
                skills: ["Node.js", "TypeScript", "PostgreSQL", "Redis", "AWS SQS", "Docker"],
            },
        },
    });

    // 3. Create 3 Realistic Job Descriptions
    const stripeJob = await prisma.job.create({
        data: {
            userId: user.id,
            company: "Stripe",
            title: "Senior Full-Stack Engineer, Checkout",
            location: "San Francisco, CA (Hybrid)",
            sourceUrl: "https://stripe.com/jobs",
            rawDescription: `About the Role:
We are looking for a Senior Full-Stack Engineer to join the Checkout team and build high-converting, low-latency payment experiences used by millions of merchants globally.

Hard Requirements:
- 5+ years of full-stack production engineering experience with TypeScript, React, and Node.js.
- Strong experience with relational databases such as PostgreSQL and query optimization.
- Proven track record building reliable payment, billing, or financial transaction systems.
- Experience designing low-latency APIs and monitoring p95/p99 performance metrics.

Preferred Qualifications:
- Experience with Next.js App Router and modern design systems.
- Familiarity with Go or Ruby in high-scale microservices.
- Experience with Kubernetes (K8s) and multi-region deployments.`,
            parsedRequirements: {
                hardRequirements: [
                    "5+ years of full-stack engineering with TypeScript, React, and Node.js",
                    "Relational databases (PostgreSQL) and query optimization",
                    "Building reliable payment, billing, or financial transaction systems",
                    "Designing low-latency APIs and reducing p95/p99 latency",
                ],
                preferred: [
                    "Next.js App Router and modern design systems",
                    "Go or Ruby in microservices",
                    "Kubernetes (K8s) and multi-region deployments",
                ],
            },
        },
    });

    const linearJob = await prisma.job.create({
        data: {
            userId: user.id,
            company: "Linear",
            title: "Staff Product Engineer",
            location: "Remote",
            sourceUrl: "https://linear.app/careers",
            rawDescription: `Build fast, keyboard-first collaborative software for high-performing product teams. Requires deep mastery of TypeScript, React state synchronization, local-first architecture, and GraphQL/Node.js.`,
            parsedRequirements: {
                hardRequirements: [
                    "Deep mastery of TypeScript and React",
                    "State synchronization and real-time UI performance",
                    "Node.js and GraphQL API design",
                ],
                preferred: ["Local-first / IndexedDB sync engines", "WebGL / Canvas rendering"],
            },
        },
    });

    await prisma.job.create({
        data: {
            userId: user.id,
            company: "Vercel",
            title: "Senior Platform Engineer, DX",
            location: "Remote",
            sourceUrl: "https://vercel.com/careers",
            rawDescription: `Help build the next generation of developer tools and cloud deployment workflows. Requires strong expertise in Next.js, TypeScript, distributed build pipelines, Docker, and AWS.`,
            parsedRequirements: {
                hardRequirements: [
                    "Deep expertise in Next.js and TypeScript",
                    "Cloud infrastructure (AWS, Docker) and CI/CD pipelines",
                ],
                preferred: ["Rust or Go CLI tooling", "Edge network routing"],
            },
        },
    });

    // 4. Create Sample Application & Evidence-Backed Analysis for Stripe
    const stripeApp = await prisma.application.create({
        data: {
            userId: user.id,
            resumeId: fullStackResume.id,
            jobId: stripeJob.id,
            status: "INTERVIEW",
            targetRole: "Senior Full-Stack Engineer, Checkout",
            notes: "Recruiter screen completed; technical architecture round next Tuesday.",
            appliedAt: new Date(),
        },
    });

    await prisma.analysis.create({
        data: {
            applicationId: stripeApp.id,
            overallScore: 88,
            skillsScore: 92,
            experienceScore: 90,
            keywordsScore: 80,
            status: "COMPLETED",
            modelProvider: "mock",
            summaryVerdict:
                "Strong alignment on all 4 core hard requirements (TypeScript/React/Node, PostgreSQL latency optimization, and payment APIs). Missing preferred experience in Go/Ruby and Kubernetes.",
            evidences: {
                create: [
                    {
                        requirement: "5+ years of full-stack experience with TypeScript, React, and Node.js",
                        importance: "REQUIRED",
                        classification: "STRONGLY_SUPPORTED",
                        confidence: 0.98,
                        resumeExcerpt:
                            "Full-Stack Software Engineer with 6 years of experience building high-throughput web applications and payment workflows using TypeScript, React, Next.js, Node.js",
                        sourceSection: "Summary & Experience",
                        explanation:
                            "Candidate explicitly states 6 years of experience with the exact required stack across both FinPay and CloudScale roles.",
                    },
                    {
                        requirement: "Relational databases (PostgreSQL) and query optimization",
                        importance: "REQUIRED",
                        classification: "STRONGLY_SUPPORTED",
                        confidence: 0.95,
                        resumeExcerpt:
                            "Optimized PostgreSQL queries and added Redis caching, reducing p95 API latency from 420ms to 95ms.",
                        sourceSection: "Experience (FinPay Technologies)",
                        explanation:
                            "Directly evidenced with concrete latency reduction metrics on PostgreSQL.",
                    },
                    {
                        requirement: "Building reliable payment, billing, or financial transaction systems",
                        importance: "REQUIRED",
                        classification: "STRONGLY_SUPPORTED",
                        confidence: 0.96,
                        resumeExcerpt:
                            "Architected idempotent checkout APIs in Node.js and TypeScript handling $40M+ in annual payment volume with 99.98% uptime.",
                        sourceSection: "Experience (FinPay Technologies)",
                        explanation:
                            "Strong domain match: built idempotent checkout APIs and SaaS billing webhooks.",
                    },
                    {
                        requirement: "Go or Ruby in high-scale microservices",
                        importance: "PREFERRED",
                        classification: "NOT_EVIDENCED",
                        confidence: 1.0,
                        resumeExcerpt: null,
                        sourceSection: null,
                        explanation:
                            "Resume lists TypeScript, JavaScript, SQL, and Python, but does not mention Go or Ruby. Do not claim this skill.",
                    },
                    {
                        requirement: "Kubernetes (K8s) and multi-region deployments",
                        importance: "PREFERRED",
                        classification: "PARTIALLY_SUPPORTED",
                        confidence: 0.7,
                        resumeExcerpt: "Infrastructure: AWS (S3, SQS, ECS), Docker, GitHub Actions",
                        sourceSection: "Skills",
                        explanation:
                            "Candidate has container orchestration experience with Docker and AWS ECS, which is adjacent to Kubernetes, though K8s itself is not explicitly listed.",
                    },
                ],
            },
            suggestions: {
                create: [
                    {
                        type: "REWRITE_BULLET",
                        originalText:
                            "Developed multi-tenant SaaS billing webhooks and automated retry queues using BullMQ and AWS SQS.",
                        proposedText:
                            "Engineered fault-tolerant SaaS billing webhooks with automated retry queues (BullMQ, AWS SQS) to guarantee reliable payment event delivery across multi-tenant accounts.",
                        rationale:
                            "Highlights payment reliability and fault tolerance required by Stripe's Checkout team using only your stated CloudScale IO experience.",
                        state: "PENDING",
                    },
                    {
                        type: "REORDER",
                        originalText:
                            "Architected idempotent checkout APIs in Node.js and TypeScript handling $40M+ in annual payment volume with 99.98% uptime.",
                        proposedText:
                            "Keep this bullet #1 under FinPay Technologies and bold '$40M+ in annual payment volume' and '99.98% uptime'.",
                        rationale:
                            "Directly proves Stripe's primary requirement for high-reliability checkout systems.",
                        state: "ACCEPTED",
                    },
                    {
                        type: "LEARNING_AREA",
                        originalText: null,
                        proposedText:
                            "If asked in interviews about Kubernetes or Go, emphasize your Docker + AWS ECS container experience and strong typed backend fundamentals in TypeScript.",
                        rationale:
                            "Honest way to address the preferred qualifications without fabricating K8s or Go experience.",
                        state: "PENDING",
                    },
                ],
            },
        },
    });

    // 5. Create a second saved Application for Linear
    await prisma.application.create({
        data: {
            userId: user.id,
            resumeId: fullStackResume.id,
            jobId: linearJob.id,
            status: "SAVED",
            targetRole: "Staff Product Engineer",
            notes: "High overlap on React/TypeScript performance work.",
        },
    });

    console.log("✅ Seed complete! Created demo candidate, 3 resumes, 3 jobs, and 1 full analysis.");
}

main()
    .catch((e) => {
        console.error("❌ Seed failed:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });