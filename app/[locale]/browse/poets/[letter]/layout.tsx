import { SkeletonSlot } from "@/components/skeletonize";
import { requireLetter } from "@/lib/public/letters";
import { PoetLetterSkeleton } from "./view";

// Checked above loading.tsx, so a 404 is sent with its real status.
export default async function LetterLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ letter: string }>;
}) {
  const { letter } = await requireLetter("poets", (await params).letter);
  return (
    <SkeletonSlot skeleton={<PoetLetterSkeleton letter={letter} />}>{children}</SkeletonSlot>
  );
}
