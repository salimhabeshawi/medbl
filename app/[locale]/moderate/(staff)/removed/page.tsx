import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { RememberShape } from "@/components/remembered-shape";
import { T } from "@/components/i18n/localized";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { outlineOf } from "@/lib/outline";
import type { BannedMember, RemovedPoem } from "@/lib/removal";
import { parsePage } from "@/lib/seo/urls";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE, RemovedFrame, RemovedView, type RemovedData } from "./view";

export const metadata = { title: "Moderation — removed poems and banned members" };

export default async function RemovedPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const page = parsePage((await searchParams).page);
  const supabase = await createClient();
  const [poems, members] = await Promise.all([
    supabase.rpc("list_removed_poems", { p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE }),
    supabase.rpc("list_banned_members"),
  ]);
  if (poems.error || members.error) {
    return (
      <RemovedFrame>
        <Alert variant="destructive">
          <AlertTriangle aria-hidden="true" />
          <AlertDescription><T ns="Removal" k="loadError" /></AlertDescription>
        </Alert>
      </RemovedFrame>
    );
  }
  // The last poem of a page may just have been restored.
  if (page > 1 && poems.data.length === 0) redirect("/moderate/removed");

  const data: RemovedData = {
    poems: poems.data as RemovedPoem[],
    page,
    members: members.data as BannedMember[],
  };
  return (
    <RemovedFrame>
      <RememberShape id="removed" shape={outlineOf(data)} />
      <RemovedView {...data} />
    </RemovedFrame>
  );
}
