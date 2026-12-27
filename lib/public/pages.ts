import "server-only";
import { notFound, permanentRedirect } from "next/navigation";
import { findMovedSlug, getPoet, listCategories, type PublicCategory, type PublicPoet } from "@/lib/public/data";
import { categoryPath, decodeSegment, isUuid, poetPath } from "@/lib/seo/urls";

/** The poet at this address. Old addresses redirect; unknown ones are a 404. */
export async function requirePoet(segment: string): Promise<PublicPoet> {
  const slug = decodeSegment(segment);
  const poet = slug ? await getPoet("slug", slug) : null;
  if (poet) return poet;
  const moved = isUuid(slug)
    ? (await getPoet("id", slug))?.slug
    : slug && (await findMovedSlug("poet", slug));
  if (moved) permanentRedirect(poetPath(moved));
  notFound();
}

/** The category at this address. Old addresses redirect; unknown ones are a 404. */
export async function requireCategory(segment: string): Promise<PublicCategory> {
  const slug = decodeSegment(segment);
  const categories = await listCategories();
  const category = categories.find((item) => item.slug === slug);
  if (category) return category;
  const moved = isUuid(slug)
    ? categories.find((item) => item.id === slug)?.slug
    : slug && (await findMovedSlug("category", slug));
  if (moved) permanentRedirect(categoryPath(moved));
  notFound();
}
