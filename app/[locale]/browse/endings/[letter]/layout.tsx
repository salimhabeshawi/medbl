import { requireEnding } from "@/lib/public/letters";

// Checked above loading.tsx, so a 404 is sent with its real status.
export default async function EndingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ letter: string }>;
}) {
  await requireEnding((await params).letter);
  return children;
}
