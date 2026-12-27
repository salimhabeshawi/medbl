import "server-only";
import { notFound } from "next/navigation";
import { listLetters, type Letter } from "@/lib/public/data";
import { decodeSegment } from "@/lib/seo/urls";

/** Long pages, so that every poem stays within three links of the landing page. */
export const LETTER_PAGE_SIZE = 48;

/** The letter at /browse/…/[letter], or a 404 when nothing starts with it. */
export async function requireLetter(kind: "poems" | "poets", segment: string): Promise<Letter> {
  const value = decodeSegment(segment);
  const letters = await listLetters();
  const found = letters[kind].find(({ letter }) => letter === (value === "other" ? "#" : value));
  if (!found) notFound();
  return found;
}
