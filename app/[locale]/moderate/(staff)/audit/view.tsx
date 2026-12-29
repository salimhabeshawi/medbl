import { BackLink } from "@/components/back-link";
import { LocalizedDate, T } from "@/components/i18n/localized";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export type AuditRow = {
  id: string;
  occurred_at: string;
  actor_id: string | null;
  table_name: string;
  operation: string;
  row_id: string | null;
  changed_columns: string[] | null;
};

/** Heading of the audit log, shared by the page and its loading state. */
export function AuditFrame({ children }: { children: React.ReactNode }) {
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

      {children}
    </div>
  );
}

export function AuditList({ rows }: { rows: AuditRow[] }) {
  return (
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
  );
}
