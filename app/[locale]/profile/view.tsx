import { LockKeyhole, ShieldAlert, UserRound, type LucideIcon } from "lucide-react";
import { StaticBackLink } from "@/components/back-link";
import { ChangeEmailForm } from "@/components/change-email-form";
import { ChangePasswordForm } from "@/components/change-password-form";
import { T } from "@/components/i18n/localized";
import { PoetDetailsForm } from "@/components/poet-details-form";
import { PrivacyDataPanel } from "@/components/privacy-data-panel";
import { AddressNotice } from "@/components/action-error";
import { PageHeader, PageShell } from "@/components/page-shell";
import { SubmitRedirectNotice } from "@/components/submit-redirect-notice";

function SectionTitle({ icon: Icon, title, intro }: { icon: LucideIcon; title: React.ReactNode; intro: React.ReactNode }) {
  return (
    <div className="skeleton-keep mb-4">
      <h2 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
        <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {title}
      </h2>
      <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{intro}</p>
    </div>
  );
}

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
    <PageShell width="text">
      <StaticBackLink href={cameFrom}>
        <T ns="Profile" k="back" />
      </StaticBackLink>
      <PageHeader
        className="skeleton-keep"
        title={<T ns="Profile" k="title" />}
        intro={<T ns="Profile" k="poetIntro" />}
      />

      <AddressNotice code={notice} tone="info" />
      <SubmitRedirectNotice />

      <section>
        <SectionTitle icon={UserRound} title={<T ns="Profile" k="poetDetailsHeading" />} intro={<T ns="Profile" k="poetDetailsIntro" />} />
        <PoetDetailsForm
          initial={initial}
          redirectTo={redirectTo}
          cameFrom={cameFrom}
        />
      </section>

      <section className="mt-12">
        <SectionTitle icon={LockKeyhole} title={<T ns="Profile" k="accountHeading" />} intro={<T ns="Profile" k="accountIntro" />} />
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
        <SectionTitle icon={ShieldAlert} title={<T ns="PrivacyData" k="heading" />} intro={<T ns="PrivacyData" k="intro" />} />
        <PrivacyDataPanel />
      </section>
    </PageShell>
  );
}
