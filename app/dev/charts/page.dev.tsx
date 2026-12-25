import type { Metadata } from "next";
import { ChartGallery } from "@/components/stats/charts/gallery";

export const metadata: Metadata = { title: "Chart gallery", robots: { index: false } };

/**
 * Every chart with no data, one point, and many points. `.dev.tsx` is a page
 * extension only in development and in E2E builds, so production never serves it.
 */
export default function ChartGalleryPage() {
  return <ChartGallery />;
}
