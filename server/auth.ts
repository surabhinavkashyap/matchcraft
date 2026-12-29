import type { Request, Response } from "express";
import { prisma } from "../src/lib/db";

export const SESSION_COOKIE = "matchcraft_user_id";
export const DEMO_EMAIL = "alex.morgan@matchcraft.dev";

export async function getCurrentUser(req: Request) {
  const userIdCookie = req.cookies?.[SESSION_COOKIE] as string | undefined;

  if (userIdCookie === "signed_out") {
    return null;
  }

  if (!userIdCookie) {
    return null;
  }

  // Only an explicit, valid session cookie authenticates a user.
  return prisma.user.findUnique({
    where: { id: userIdCookie },
  });
}

export function setSessionCookie(res: Response, value: string, maxAgeMs?: number) {
  res.cookie(SESSION_COOKIE, value, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    ...(maxAgeMs ? { maxAge: maxAgeMs } : {}),
  });
}
