export type UserRole = "member" | "moderator" | "admin" | "super_admin";

export function isModerator(role: UserRole): boolean {
  // "admin" is a deprecated role with moderator-level powers only.
  return role === "moderator" || role === "admin" || role === "super_admin";
}
