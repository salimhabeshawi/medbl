import "server-only";
import { notFound, redirect } from "next/navigation";
import {
  getCurrentUserWithRole,
  isModerator,
  isSuperAdmin,
  type UserRole,
} from "@/lib/moderation";

/**
 * Server-side access checks. The role is read from the database on every
 * request (de-duplicated within one request), never from the client. The
 * database repeats every check, so these only decide what to render.
 */
export async function getCurrentRole(): Promise<UserRole | null> {
  return (await getCurrentUserWithRole())?.role ?? null;
}

export async function requireStaff() {
  const user = await getCurrentUserWithRole();
  if (!user) redirect("/login");
  if (!isModerator(user.role)) redirect("/home");
  return user;
}

/** 404 for everyone else, so the page's existence is not revealed. */
export async function requireSuperAdmin() {
  const user = await getCurrentUserWithRole();
  if (!user || !isSuperAdmin(user.role)) notFound();
  return user;
}
