import { BackLink } from "@/components/back-link";
import { ModeratorManager } from "@/components/moderator-manager";
import { T } from "@/components/i18n/localized";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { ModeratorRow } from "@/lib/admin-users";
import { requireSuperAdmin } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Moderation — moderators" };

export default async function ModeratorsPage() {
  await requireSuperAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_moderators");

  return (
    <div>
      <BackLink fallbackHref="/moderate"><T ns="Moderate" k="backModeration" /></BackLink>
      <h2 className="font-serif text-2xl font-semibold"><T ns="Moderate" k="adminsTab" /></h2>
      <p className="mt-2 mb-6 max-w-2xl text-sm leading-6 text-muted-foreground">
        <T ns="Moderate" k="adminsIntro" />
      </p>
      {error ? (
        <Alert variant="destructive">
          <AlertDescription><T ns="Moderate" k="adminsLoadError" /></AlertDescription>
        </Alert>
      ) : (
        <ModeratorManager moderators={(data ?? []) as ModeratorRow[]} />
      )}
    </div>
  );
}
