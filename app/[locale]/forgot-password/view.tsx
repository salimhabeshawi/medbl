import { AddressNotice } from "@/components/action-error";
import { BackLink } from "@/components/back-link";
import { ForgotPasswordForm } from "@/components/recovery-forms";
import { T } from "@/components/i18n/localized";
import { AuthCard } from "@/components/page-shell";

/** Shared by the page and its loading state. */
export function ForgotPasswordView({ error }: { error?: string }) {
  return (
    <AuthCard
      back={<BackLink fallbackHref="/login"><T ns="Recovery" k="backToLogin" /></BackLink>}
      title={<T ns="Recovery" k="forgotTitle" />}
      intro={<T ns="Recovery" k="forgotSubtitle" />}
    >
      <AddressNotice code={error} tone="info" />
      <ForgotPasswordForm />
    </AuthCard>
  );
}
