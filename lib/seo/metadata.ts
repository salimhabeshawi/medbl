import type { Metadata } from "next";
import { clampDescription } from "./text";
import { absoluteUrl } from "./urls";

/**
 * Metadata for one public page. Always Amharic: crawlers send no cookie, and
 * the interface language never changes a title or canonical address.
 */
export function publicMetadata(page: {
  path: string;
  title: string;
  description: string;
  image?: string;
  type?: "website" | "article" | "profile";
  index?: boolean;
  /** Another page that is the original of this one. */
  canonicalPath?: string;
}): Metadata {
  const description = clampDescription(page.description);
  const url = absoluteUrl(page.canonicalPath ?? page.path);
  const images = [
    { url: absoluteUrl(page.image ?? "/opengraph-image.png"), width: 1200, height: 630, alt: page.title },
  ];
  return {
    title: { absolute: page.title },
    description,
    alternates: {
      canonical: url,
      types: { "application/rss+xml": absoluteUrl("/feed.xml") },
    },
    ...(page.index === false ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: page.type ?? "website",
      title: page.title,
      description,
      url,
      siteName: "መድብል Medbl",
      locale: "am_ET",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description,
      images: images.map(({ url: image }) => image),
    },
  };
}

/** Account, moderation, and utility pages. */
export const PRIVATE_ROBOTS = { index: false, follow: false } as const;
