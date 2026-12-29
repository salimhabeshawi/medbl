import { SkeletonSlot } from "@/components/skeletonize";
import { requireEnding } from "@/lib/public/letters";
import { EndingSkeleton } from "./view";

// Checked above loading.tsx, so a 404 is sent with its real status.
export default async function EndingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ letter: string }>;
}) {
  const ending = await requireEnding((await params).letter);
  return (
    <SkeletonSlot skeleton={<EndingSkeleton ending={ending} />}>{children}</SkeletonSlot>
  );
}
