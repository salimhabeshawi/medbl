import { notFound, permanentRedirect } from "next/navigation";
import { getPoem } from "@/lib/public/data";
import { decodeSegment, isUuid, parsePoemNumber, poemPath } from "@/lib/seo/urls";

export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

/** Addresses without the slug, and old ones with the database id, keep working. */
export default async function OldPoemAddress({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const segment = decodeSegment((await params).number);
  const key = isUuid(segment) ? segment : parsePoemNumber(segment);
  const poem = key ? await getPoem(key) : null;
  if (!poem) notFound();
  permanentRedirect(poemPath(poem));
}
