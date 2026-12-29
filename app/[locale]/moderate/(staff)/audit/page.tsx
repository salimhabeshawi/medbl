import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/roles";
import { LocalizedEmptyState } from "@/components/i18n/localized";
import { RememberShape } from "@/components/remembered-shape";
import { outlineOf } from "@/lib/outline";
import { AuditFrame, AuditList, type AuditRow } from "./view";

export const metadata: Metadata = {
  title: "Moderation — audit log",
  robots: { index: false, follow: false },
};

export default async function ModerateAuditPage() {
  await requireStaff();

  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_log")
    .select("id, occurred_at, actor_id, table_name, operation, row_id, changed_columns")
    .order("occurred_at", { ascending: false })
    .limit(50);

  const rows = (data ?? []) as AuditRow[];

  return (
    <AuditFrame>
      {rows.length === 0 ? (
        <LocalizedEmptyState ns="Audit" titleKey="emptyTitle" descKey="emptyDesc" />
      ) : (
        <>
          <RememberShape id="audit" shape={outlineOf(rows.slice(0, 20))} />
          <AuditList rows={rows} />
        </>
      )}
    </AuditFrame>
  );
}
