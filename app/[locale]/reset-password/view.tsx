import { BackLink } from "@/components/back-link";
import { ResetPasswordForm } from "@/components/recovery-forms";
import { T } from "@/components/i18n/localized";
import { AuthCard } from "@/components/page-shell";

/** Shared by the page and its loading state. */
export function ResetPasswordView() {
  return (
    <AuthCard
      back={<BackLink fallbackHref="/login"><T ns="Recovery" k="backToLogin" /></BackLink>}
      title={<T ns="Recovery" k="resetTitle" />}
      intro={<T ns="Recovery" k="resetSubtitle" />}
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}
