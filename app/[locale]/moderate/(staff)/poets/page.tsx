import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { LocalizedEmptyState, T } from "@/components/i18n/localized";
import { RememberShape } from "@/components/remembered-shape";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { outlineOf } from "@/lib/outline";
import { QUEUE_PAGE_SIZE } from "@/lib/paging";
import type { StaffPoet } from "@/lib/removal";
import { parsePage } from "@/lib/seo/urls";
import { createClient } from "@/lib/supabase/server";
import { poetFilter } from "./filter";
import { PoetList, PoetsFrame } from "./view";

export const metadata = { title: "Moderation — poets" };

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function StaffPoetsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = first(params.q).trim().slice(0, 120);
  const filter = poetFilter(first(params.show));
  const page = parsePage(params.page);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_poets_for_staff", {
    p_query: q || null,
    p_filter: filter,
    p_limit: QUEUE_PAGE_SIZE,
    p_offset: (page - 1) * QUEUE_PAGE_SIZE,
  });
  const poets = (data ?? []) as StaffPoet[];
  if (!error && page > 1 && poets.length === 0) redirect("/moderate/poets");
  const plain = !q && filter === "all" && page === 1;

  return (
    <PoetsFrame q={q} filter={filter}>
      {error ? (
        <Alert variant="destructive">
          <AlertTriangle aria-hidden="true" />
          <AlertDescription><T ns="ActionErrors" k="failed" /></AlertDescription>
        </Alert>
      ) : poets.length === 0 ? (
        <LocalizedEmptyState ns="StaffPoets" titleKey="emptyTitle" descKey="emptyDesc" />
      ) : (
        <>
          {plain ? <RememberShape id="staff-poets" shape={outlineOf(poets)} /> : null}
          <PoetList poets={poets} q={q} filter={filter} page={page} />
        </>
      )}
    </PoetsFrame>
  );
}
