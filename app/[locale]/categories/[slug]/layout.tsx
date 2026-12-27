import { requireCategory } from "@/lib/public/pages";

// Checked above loading.tsx, so redirects and 404s are sent with their real
// status before anything streams.
export default async function CategoryLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  await requireCategory((await params).slug);
  return children;
}
