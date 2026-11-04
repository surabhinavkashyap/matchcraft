"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

const SESSION_COOKIE = "matchcraft_user_id";
const DEMO_EMAIL = "alex.morgan@matchcraft.dev";

export async function getCurrentUser() {
    const cookieStore = await cookies();
    const userIdCookie = cookieStore.get(SESSION_COOKIE)?.value;

    // Explicitly signed out
    if (userIdCookie === "signed_out") {
        return null;
    }

    // Look up user by session cookie
    if (userIdCookie) {
        const user = await prisma.user.findUnique({
            where: { id: userIdCookie },
        });
        if (user) return user;
    }

    // Default fallback to seeded Demo Candidate for frictionless local exploration
    const demoUser = await prisma.user.findUnique({
        where: { email: DEMO_EMAIL },
    });

    return demoUser;
}

export async function loginAsDemoAction() {
    const demoUser = await prisma.user.upsert({
        where: { email: DEMO_EMAIL },
        update: {},
        create: {
            email: DEMO_EMAIL,
            name: "Alex Morgan",
            role: "Senior Full-Stack Engineer",
        },
    });

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, demoUser.id, {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    redirect("/");
}

export async function loginWithEmailAction(formData: FormData) {
    const email = (formData.get("email") as string)?.trim().toLowerCase();
    const name = (formData.get("name") as string)?.trim() || "Candidate";
    const role = (formData.get("role") as string)?.trim() || "Software Engineer";

    if (!email || !email.includes("@")) {
        throw new Error("Please provide a valid email address.");
    }

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            ...(name ? { name } : {}),
            ...(role ? { role } : {}),
        },
        create: {
            email,
            name,
            role,
        },
    });

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, user.id, {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
    });

    redirect("/");
}

export async function logoutAction() {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, "signed_out", {
        httpOnly: true,
        path: "/",
    });

    redirect("/login");
}