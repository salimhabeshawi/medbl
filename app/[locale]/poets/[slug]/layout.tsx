import { SkeletonSlot } from "@/components/skeletonize";
import { requirePoet } from "@/lib/public/pages";
import { PoetSkeleton } from "./view";

// Checked above loading.tsx, so redirects and 404s are sent with their real status.
export default async function PoetLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const poet = await requirePoet((await params).slug);
  return <SkeletonSlot skeleton={<PoetSkeleton poet={poet} />}>{children}</SkeletonSlot>;
}
