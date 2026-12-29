import { LockKeyhole, ShieldAlert, UserRound } from "lucide-react";
import { StaticBackLink } from "@/components/back-link";
import { ChangeEmailForm } from "@/components/change-email-form";
import { ChangePasswordForm } from "@/components/change-password-form";
import { T } from "@/components/i18n/localized";
import { PoetDetailsForm } from "@/components/poet-details-form";
import { PrivacyDataPanel } from "@/components/privacy-data-panel";
import { AddressNotice } from "@/components/action-error";
import { PageTitle } from "@/components/skeletonize";
import { SubmitRedirectNotice } from "@/components/submit-redirect-notice";

/** The profile page, shared by the page and its loading state. */
export function ProfileView({
  initial,
  email,
  googleOnly,
  redirectTo,
  cameFrom,
  notice,
}: {
  initial: React.ComponentProps<typeof PoetDetailsForm>["initial"];
  email: string;
  /** Signed in with Google only, so there is no password to change. */
  googleOnly: boolean;
  redirectTo: string | null;
  cameFrom: string;
  /** A code from the address, after a password reset. */
  notice?: string;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <StaticBackLink href={cameFrom}>
        <T ns="Profile" k="back" />
      </StaticBackLink>
      <div className="skeleton-keep mb-10 max-w-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          <T ns="Profile" k="eyebrow" />
        </p>
        <PageTitle className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="Profile" k="title" />
        </PageTitle>
        <p className="text-sm leading-7 text-muted-foreground sm:text-base">
          <T ns="Profile" k="poetIntro" />
        </p>
      </div>

      <AddressNotice code={notice} tone="info" />
      <SubmitRedirectNotice />

      <section className="mb-12">
        <div className="skeleton-keep mb-5 flex items-start gap-3">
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
          initial={initial}
          redirectTo={redirectTo}
          cameFrom={cameFrom}
        />
      </section>

      <section>
        <div className="skeleton-keep mb-5 flex items-start gap-3">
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
          <ChangeEmailForm currentEmail={email} />
          {googleOnly ? (
            <p className="rounded-lg border border-border bg-card px-4 py-4 text-sm text-muted-foreground">
              <T ns="PrivacyData" k="googleOnlyNote" />
            </p>
          ) : (
            <ChangePasswordForm />
          )}
        </div>
      </section>

      <section className="mt-12">
        <div className="skeleton-keep mb-5 flex items-start gap-3">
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
