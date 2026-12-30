/**
 * The rules for a new password. They repeat what Supabase Auth demands on the live
 * project (Authentication → Providers → Email), which has the last word: change both
 * together, or the list says something is fine and the answer is still a refusal.
 */
export const PASSWORD_MIN = 8;

/** Supabase counts only these as symbols, and only a–z and A–Z as letters. */
const SYMBOLS = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";

export const PASSWORD_RULES = [
  { id: "length", met: (password: string) => [...password].length >= PASSWORD_MIN },
  { id: "lower", met: (password: string) => /[a-z]/.test(password) },
  { id: "upper", met: (password: string) => /[A-Z]/.test(password) },
  { id: "number", met: (password: string) => /[0-9]/.test(password) },
  { id: "symbol", met: (password: string) => [...password].some((c) => SYMBOLS.includes(c)) },
] as const;

export type PasswordStrength = "weak" | "fair" | "good" | "strong";

export const isPasswordAccepted = (password: string) => PASSWORD_RULES.every(({ met }) => met(password));

/** "Good" is what is accepted. Only more length makes it "strong". */
export function passwordStrength(password: string): PasswordStrength {
  if (isPasswordAccepted(password)) return [...password].length >= 12 ? "strong" : "good";
  return PASSWORD_RULES.filter(({ met }) => met(password)).length >= 3 ? "fair" : "weak";
}
