import { ModeratorManager } from "@/components/moderator-manager";
import { RememberShape } from "@/components/remembered-shape";
import { T } from "@/components/i18n/localized";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { ModeratorRow } from "@/lib/admin-users";
import { requireSuperAdmin } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { outlineOf } from "@/lib/outline";
import { AdminsFrame } from "./view";

export const metadata = { title: "Moderation — moderators" };

export default async function ModeratorsPage() {
  await requireSuperAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_moderators");

  const moderators = (data ?? []) as ModeratorRow[];

  return (
    <AdminsFrame>
      {error ? (
        <Alert variant="destructive">
          <AlertDescription><T ns="Moderate" k="adminsLoadError" /></AlertDescription>
        </Alert>
      ) : (
        <>
          <RememberShape id="moderators" shape={outlineOf(moderators)} />
          <ModeratorManager moderators={moderators} />
        </>
      )}
    </AdminsFrame>
  );
}
