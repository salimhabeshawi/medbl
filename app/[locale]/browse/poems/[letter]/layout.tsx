import { requireLetter } from "@/lib/public/letters";

// Checked above loading.tsx, so a 404 is sent with its real status.
export default async function LetterLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ letter: string }>;
}) {
  await requireLetter("poems", (await params).letter);
  return children;
}
