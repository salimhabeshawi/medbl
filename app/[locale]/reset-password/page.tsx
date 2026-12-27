import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { BackLink } from "@/components/back-link";
import { ResetPasswordForm } from "@/components/recovery-forms";
import { T } from "@/components/i18n/localized";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <BackLink fallbackHref="/login">
          <T ns="Recovery" k="backToLogin" />
        </BackLink>
        <Card className="w-full border-primary/15 shadow-lg">
          <CardContent className="p-8">
            <h1 className="mb-2 text-2xl font-bold">
              <T ns="Recovery" k="resetTitle" />
            </h1>
            <p className="mb-6 text-sm text-muted-foreground">
              <T ns="Recovery" k="resetSubtitle" />
            </p>
            <ResetPasswordForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
