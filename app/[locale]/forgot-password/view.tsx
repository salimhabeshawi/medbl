import { AddressNotice } from "@/components/action-error";
import { Card, CardContent } from "@/components/ui/card";
import { BackLink } from "@/components/back-link";
import { ForgotPasswordForm } from "@/components/recovery-forms";
import { T } from "@/components/i18n/localized";
import { PageTitle } from "@/components/skeletonize";

/** Shared by the page and its loading state. */
export function ForgotPasswordView({ error }: { error?: string }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <BackLink fallbackHref="/login">
          <T ns="Recovery" k="backToLogin" />
        </BackLink>
        <Card className="w-full border-primary/15 shadow-lg">
          <CardContent className="p-8">
            <PageTitle className="mb-2 text-2xl font-bold">
              <T ns="Recovery" k="forgotTitle" />
            </PageTitle>
            <p className="mb-6 text-sm text-muted-foreground">
              <T ns="Recovery" k="forgotSubtitle" />
            </p>
            <AddressNotice code={error} tone="info" />
            <ForgotPasswordForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
