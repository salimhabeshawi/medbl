import "server-only";
import { notFound } from "next/navigation";
import { listLetters, listLineEndings, type Letter, type LineEnding } from "@/lib/public/data";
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

/** The letter at /browse/endings/[letter], or a 404 when no line ends with it. */
export async function requireEnding(segment: string): Promise<LineEnding> {
  const value = decodeSegment(segment);
  const found = (await listLineEndings()).find(({ letter }) => letter === value);
  if (!found) notFound();
  return found;
}
