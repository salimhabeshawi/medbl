import { SkeletonSlot } from "@/components/skeletonize";
import { PoemSkeleton, requirePoem } from "./view";

// Checked above loading.tsx, so redirects and 404s are sent with their real status.
export default async function PoemLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ number: string; slug: string }>;
}) {
  const poem = await requirePoem(params);
  return <SkeletonSlot skeleton={<PoemSkeleton poem={poem} />}>{children}</SkeletonSlot>;
}
