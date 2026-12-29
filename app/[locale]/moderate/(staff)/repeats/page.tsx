import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { LocalizedEmptyState, T } from "@/components/i18n/localized";
import { RememberShape } from "@/components/remembered-shape";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { outlineOf } from "@/lib/outline";
import { QUEUE_PAGE_SIZE } from "@/lib/paging";
import type { RepeatPair } from "@/lib/repeats";
import { parsePage } from "@/lib/seo/urls";
import { createClient } from "@/lib/supabase/server";
import { PairList, RepeatsFrame } from "./view";

export const metadata = { title: "Moderation — repeated poems" };

export default async function RepeatsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const page = parsePage((await searchParams).page);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_repeat_pairs", {
    p_limit: QUEUE_PAGE_SIZE,
    p_offset: (page - 1) * QUEUE_PAGE_SIZE,
  });
  const pairs = (data ?? []) as RepeatPair[];
  // The last pair of a page may just have been settled.
  if (!error && page > 1 && pairs.length === 0) redirect("/moderate/repeats");
  return (
    <RepeatsFrame>
      {error ? (
        <Alert variant="destructive">
          <AlertTriangle aria-hidden="true" />
          <AlertDescription><T ns="ActionErrors" k="failed" /></AlertDescription>
        </Alert>
      ) : (
        <>
          {page === 1 ? <RememberShape id="repeat-pairs" shape={outlineOf(pairs)} /> : null}
          {pairs.length > 0 ? (
            <PairList pairs={pairs} page={page} />
          ) : (
            <LocalizedEmptyState ns="Repeats" titleKey="emptyTitle" descKey="emptyDesc" />
          )}
        </>
      )}
    </RepeatsFrame>
  );
}
