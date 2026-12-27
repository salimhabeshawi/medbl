import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/favorites";
import { PoetDetailsForm } from "@/components/poet-details-form";
import { ChangeEmailForm } from "@/components/change-email-form";
import { ChangePasswordForm } from "@/components/change-password-form";
import { PrivacyDataPanel } from "@/components/privacy-data-panel";
import { ShieldAlert, UserRound, LockKeyhole } from "lucide-react";
import { StaticBackLink } from "@/components/back-link";
import { T } from "@/components/i18n/localized";
import { gcToEc } from "@/lib/calendar";
import { safeRedirectPath } from "@/lib/safe-redirect";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your profile",
  robots: { index: false, follow: false },
};

function internalPath(value: string | null): string | null {
  if (!value) return null;
  const safe = safeRedirectPath(value, "");
  return safe || null;
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const rawRedirect = Array.isArray(params.redirect)
    ? params.redirect[0]
    : params.redirect;
  const redirectTo = internalPath(rawRedirect ?? null);
  if (!user) {
    const target = redirectTo
      ? `/profile?redirect=${encodeURIComponent(redirectTo)}`
      : "/profile";
    redirect(`/login?next=${encodeURIComponent(target)}`);
  }

  // Fallback target when no ?redirect= param exists: the page the user
  // navigated here from (Referer), else the app home.
  const h = await headers();
  const referer = h.get("referer");
  let cameFrom: string | null = null;
  if (referer) {
    try {
      const u = new URL(referer);
      // Only our own pages: another site's path would be a dead link here.
      if (u.host === h.get("host")) {
        cameFrom = internalPath(u.pathname + u.search);
      }
    } catch {
      cameFrom = null;
    }
  }
  if (cameFrom && /^\/(profile|login|signup|auth)\b/.test(cameFrom)) {
    cameFrom = null;
  }

  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("poet_id")
    .eq("id", user.id)
    .maybeSingle();

  let poet: {
    name_am: string;
    name_en: string | null;
    birth_year: number | null;
    bio: string | null;
  } | null = null;
  if (profile?.poet_id) {
    const { data } = await supabase
      .from("poets")
      .select("name_am, name_en, birth_year, bio")
      .eq("id", profile.poet_id)
      .maybeSingle();
    poet = data;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <StaticBackLink href={cameFrom ?? "/home"}>
        <T ns="Profile" k="back" />
      </StaticBackLink>
      <div className="mb-10 max-w-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          <T ns="Profile" k="eyebrow" />
        </p>
        <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="Profile" k="title" />
        </h1>
        <p className="text-sm leading-7 text-muted-foreground sm:text-base">
          <T ns="Profile" k="poetIntro" />
        </p>
      </div>

      {redirectTo?.startsWith("/submit") ? (
        <p className="mb-8 rounded-lg border border-primary/25 bg-accent/40 px-4 py-4 text-sm leading-6 text-foreground">
          <T ns="Profile" k="redirectNotice" />
        </p>
      ) : null}

      <section className="mb-12">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="size-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">
              <T ns="Profile" k="poetDetailsHeading" />
            </h2>
            <p className="text-sm text-muted-foreground">
              <T ns="Profile" k="poetDetailsIntro" />
            </p>
          </div>
        </div>
        <PoetDetailsForm
          initial={{
            nameAm: poet?.name_am ?? "",
            nameEn: poet?.name_en ?? "",
            birthYear:
              poet?.birth_year != null ? String(gcToEc(poet.birth_year)) : "",
            bio: poet?.bio ?? "",
          }}
          redirectTo={redirectTo}
          cameFrom={cameFrom ?? "/home"}
        />
      </section>

      <section>
        <div className="mb-5 flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-secondary">
            <LockKeyhole className="size-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">
              <T ns="Profile" k="accountHeading" />
            </h2>
            <p className="text-sm text-muted-foreground">
              <T ns="Profile" k="accountIntro" />
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <ChangeEmailForm currentEmail={user.email ?? ""} />
          {Array.isArray(user.app_metadata?.providers) &&
          user.app_metadata.providers.length === 1 &&
          user.app_metadata.providers[0] === "google" ? (
            <p className="rounded-lg border border-border bg-card px-4 py-4 text-sm text-muted-foreground">
              <T ns="PrivacyData" k="googleOnlyNote" />
            </p>
          ) : (
            <ChangePasswordForm />
          )}
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="size-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">
              <T ns="PrivacyData" k="heading" />
            </h2>
            <p className="text-sm text-muted-foreground">
              <T ns="PrivacyData" k="intro" />
            </p>
          </div>
        </div>
        <PrivacyDataPanel />
      </section>
    </div>
  );
}
