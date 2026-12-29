import type { Metadata } from "next";
import { LoginView } from "./view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; next?: string }>;
}) {
  const { error, message, next: rawNext } = await searchParams;
  const next = typeof rawNext === "string" ? rawNext : undefined;

  return <LoginView error={error} message={message} next={next} />;
}
