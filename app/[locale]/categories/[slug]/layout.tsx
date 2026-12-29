import { PoemListingSkeleton } from "@/components/poem-listing";
import { SkeletonSlot } from "@/components/skeletonize";
import { requireCategory } from "@/lib/public/pages";
import { categoryListing } from "./view";

// Checked above loading.tsx, so redirects and 404s are sent with their real
// status before anything streams.
export default async function CategoryLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const category = await requireCategory((await params).slug);
  return (
    <SkeletonSlot skeleton={<PoemListingSkeleton {...categoryListing(category)} />}>
      {children}
    </SkeletonSlot>
  );
}
