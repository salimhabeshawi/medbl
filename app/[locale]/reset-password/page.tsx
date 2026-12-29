import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUserWithRole } from "@/lib/moderation";
import { RECOVERY_COOKIE } from "@/lib/recovery";
import { ResetPasswordView } from "./view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const user = await getCurrentUserWithRole();
  if (!user) redirect("/forgot-password?error=linkExpired");
  // Signed in without a reset link: the profile asks for the current password.
  if ((await cookies()).get(RECOVERY_COOKIE)?.value !== user.id) redirect("/profile");
  return <ResetPasswordView />;
}
