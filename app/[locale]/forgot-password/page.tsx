import type { Metadata } from "next";
import { ForgotPasswordView } from "./view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return <ForgotPasswordView error={(await searchParams).error} />;
}
