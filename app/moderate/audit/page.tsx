import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserWithRole, isModerator } from "@/lib/moderation";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LocalizedDate, LocalizedEmptyState, T } from "@/components/i18n/localized";

export const metadata: Metadata = {
  title: "Moderation — audit log",
  robots: { index: false, follow: false },
};

type AuditRow = {
  id: string;
  occurred_at: string;
  actor_id: string | null;
  table_name: string;
  operation: string;
  row_id: string | null;
  changed_columns: string[] | null;
};

export default async function ModerateAuditPage() {
  const user = await getCurrentUserWithRole();
  if (!user) redirect("/login");
  if (!isModerator(user.role)) redirect("/home");

  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_log")
    .select("id, occurred_at, actor_id, table_name, operation, row_id, changed_columns")
    .order("occurred_at", { ascending: false })
    .limit(50);

  const rows = (data ?? []) as AuditRow[];

  return (
    <div>
      <BackLink fallbackHref="/moderate">
        <T ns="Moderate" k="backModeration" />
      </BackLink>
      <h2 className="mb-2 font-serif text-2xl font-semibold">
        <T ns="Audit" k="title" />
      </h2>
      <p className="mb-6 text-sm text-muted-foreground">
        <T ns="Audit" k="subtitle" />
      </p>

      {rows.length === 0 ? (
        <LocalizedEmptyState
          ns="Audit"
          titleKey="emptyTitle"
          descKey="emptyDesc"
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.id}>
              <Card className="border-border bg-card shadow-none">
                <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{row.table_name}</Badge>
                      <Badge
                        variant={
                          row.operation === "DELETE"
                            ? "destructive"
                            : row.operation === "INSERT"
                              ? "default"
                              : "secondary"
                        }
                      >
                        {row.operation}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {row.changed_columns?.length
                        ? row.changed_columns.join(", ")
                        : "—"}
                    </p>
                  </div>
                  <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    <LocalizedDate iso={row.occurred_at} variant="numeric" />
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
