import Link from "next/link";
import { signup } from "@/app/actions";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { Card, CardContent } from "@/components/ui/card";
import { SignupForm } from "@/components/signup-form";
import { BackLink } from "@/components/back-link";
import { T } from "@/components/i18n/localized";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <BackLink fallbackHref="/home"><T ns="Auth" k="backHome" /></BackLink>
        <Card className="w-full border-primary/15 shadow-lg">
          <CardContent className="p-8">
            <h1 className="mb-6 text-2xl font-bold"><T ns="Auth" k="signupTitle" /></h1>

            {error ? (
              <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <GoogleAuthButton
              next={typeof next === "string" ? next : undefined}
            />

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              <T ns="Auth" k="or" />
              <div className="h-px flex-1 bg-border" />
            </div>

            <SignupForm
              action={signup}
              next={typeof next === "string" ? next : undefined}
            />

            <p className="mt-6 text-center text-sm text-muted-foreground">
              <T ns="Auth" k="hasAccount" />{" "}
              <Link href="/login" className="font-medium underline">
                <T ns="Auth" k="login" />
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
