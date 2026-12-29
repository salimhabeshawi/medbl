import type { Metadata } from "next";
import { SignupView } from "./view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign up",
  robots: { index: false, follow: false },
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next: rawNext } = await searchParams;
  const next = typeof rawNext === "string" ? rawNext : undefined;

  return <SignupView error={error} next={next} />;
}
