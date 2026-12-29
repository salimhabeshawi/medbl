import { redirect } from "next/navigation";
import { ListPagination } from "@/components/list-pagination";
import { pageHref } from "@/lib/paging";
import { parsePage } from "@/lib/seo/urls";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/roles";
import { LocalizedEmptyState } from "@/components/i18n/localized";
import { RememberShape } from "@/components/remembered-shape";
import { outlineOf } from "@/lib/outline";
import { AuditFrame, AuditList, PAGE_SIZE, type AuditRow } from "./view";

export const metadata: Metadata = {
  title: "Moderation — audit log",
  robots: { index: false, follow: false },
};

export default async function ModerateAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  await requireStaff();

  const page = parsePage((await searchParams).page);
  const supabase = await createClient();
  const { data } = await supabase.rpc("list_audit_log", {
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  const rows = (data ?? []) as AuditRow[];
  if (page > 1 && rows.length === 0) redirect("/moderate/audit");

  return (
    <AuditFrame>
      {rows.length === 0 ? (
        <LocalizedEmptyState ns="Audit" titleKey="emptyTitle" descKey="emptyDesc" />
      ) : (
        <>
          <RememberShape id="audit" shape={outlineOf(rows.slice(0, 20))} />
          <AuditList rows={rows} />
          <ListPagination
            page={page}
            totalPages={Math.ceil(Number(rows[0].total_count) / PAGE_SIZE)}
            href={pageHref("/moderate/audit")}
          />
        </>
      )}
    </AuditFrame>
  );
}
