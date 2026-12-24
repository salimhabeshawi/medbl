import Link from "next/link";
import { login } from "@/app/actions";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/submit-button";
import { TurnstileField } from "@/components/turnstile-widget";
import { Card, CardContent } from "@/components/ui/card";
import { BackLink } from "@/components/back-link";
import { T } from "@/components/i18n/localized";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; next?: string }>;
}) {
  const { error, message, next } = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <BackLink fallbackHref="/home"><T ns="Auth" k="backHome" /></BackLink>
        <Card className="w-full border-primary/15 shadow-lg">
          <CardContent className="p-8">
            <h1 className="mb-6 text-2xl font-bold"><T ns="Auth" k="loginTitle" /></h1>

            {error ? (
              <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}
            {message ? (
              <p className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
                {message}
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

            <form action={login} className="form-stack">
              {next ? <input type="hidden" name="next" value={next} /> : null}
              <label className="flex flex-col gap-1 text-sm font-medium">
                <T ns="Auth" k="emailLabel" />
                <Input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  className="rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                <T ns="Auth" k="passwordLabel" />
                <Input
                  type="password"
                  name="password"
                  required
                  autoComplete="current-password"
                  className="rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                />
              </label>
              <TurnstileField />
              <SubmitButton
                className="w-full"
                pendingLabel={<T ns="Common" k="loading" />}
              >
                <T ns="Auth" k="loginBtn" />
              </SubmitButton>
            </form>

            <p className="mt-4 text-center text-sm">
              <Link
                href="/forgot-password"
                className="text-muted-foreground underline underline-offset-4 hover:text-primary"
              >
                <T ns="Recovery" k="forgotLink" />
              </Link>
            </p>

            <p className="mt-4 text-center text-sm text-muted-foreground">
              <T ns="Auth" k="noAccount" />{" "}
              <Link href="/signup" className="font-medium underline">
                <T ns="Auth" k="signup" />
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
