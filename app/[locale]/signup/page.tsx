import type { Metadata } from "next";
import Link from "next/link";
import { signup } from "@/app/actions";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { Card, CardContent } from "@/components/ui/card";
import { SignupForm } from "@/components/signup-form";
import { BackLink } from "@/components/back-link";
import { T } from "@/components/i18n/localized";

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

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <BackLink fallbackHref="/home"><T ns="Auth" k="backHome" /></BackLink>
        <Card className="w-full border-primary/15 shadow-lg">
          <CardContent className="p-8">
            <h1 className="mb-6 text-2xl font-bold"><T ns="Auth" k="signupTitle" /></h1>

            {error ? (
              <p className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <GoogleAuthButton
              next={next}
            />

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              <T ns="Auth" k="or" />
              <div className="h-px flex-1 bg-border" />
            </div>

            <SignupForm
              action={signup}
              next={next}
            />

            <p className="mt-6 text-center text-sm text-muted-foreground">
              <T ns="Auth" k="hasAccount" />{" "}
              <Link
                href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
                className="font-medium underline"
              >
                <T ns="Auth" k="login" />
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
