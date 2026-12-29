import { PoemListingSkeleton } from "@/components/poem-listing";
import { SkeletonSlot } from "@/components/skeletonize";
import { requireLetter } from "@/lib/public/letters";
import { letterListing } from "./view";

// Checked above loading.tsx, so a 404 is sent with its real status.
export default async function LetterLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ letter: string }>;
}) {
  const { letter } = await requireLetter("poems", (await params).letter);
  return (
    <SkeletonSlot skeleton={<PoemListingSkeleton {...letterListing(letter)} />}>
      {children}
    </SkeletonSlot>
  );
}
