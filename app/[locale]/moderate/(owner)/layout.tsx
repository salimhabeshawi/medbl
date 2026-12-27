import type { Metadata } from "next";
import { ModerateShell } from "@/components/moderate-shell";
import { requireSuperAdmin } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Moderation",
  robots: { index: false, follow: false },
};

// Checked here so the 404 status is sent before anything streams. Pages check
// again, because layouts do not re-run on client-side navigation.
export default async function OwnerLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireSuperAdmin();
  return <ModerateShell isSuperAdmin>{children}</ModerateShell>;
}
