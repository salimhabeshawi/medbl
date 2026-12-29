import { BackLink } from "@/components/back-link";
import { LocalizedDate, T } from "@/components/i18n/localized";
import { Card, CardContent } from "@/components/ui/card";

export type AuditRow = {
  id: string;
  occurred_at: string;
  actor_name: string | null;
  actor_role: string | null;
  table_name: string;
  operation: string;
  changed_columns: string[] | null;
  /** The title or name of what was changed. */
  subject: string | null;
  total_count: number;
};

export const PAGE_SIZE = 50;

/** What happened, in words. Unknown combinations fall back to "changed". */
function actionKey({ table_name, operation, changed_columns }: AuditRow): string {
  const changed = new Set(changed_columns ?? []);
  if (table_name === "profiles") {
    if (changed.has("role")) return "didRole";
    if (changed.has("banned_at")) return "didBan";
  }
  if (table_name === "poets" && changed.has("verified")) return "didVerify";
  if (operation === "UPDATE" && changed.has("status")) return "didReview";
  if (operation === "UPDATE" && changed.has("attribution_status")) return "didAttribution";
  return operation === "INSERT" ? "didAdd" : operation === "DELETE" ? "didRemove" : "didChange";
}

const KINDS = new Set(["poems", "poem_submissions", "poets", "categories", "reports", "profiles"]);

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
                <p className="text-sm break-words">
                  <span className="font-medium">
                    {row.actor_name ?? (
                      <T
                        ns="Audit"
                        k={
                          row.actor_role === null
                            ? "system"
                            : row.actor_role === "member"
                              ? "someMember"
                              : "someModerator"
                        }
                      />
                    )}
                  </span>
                  <span className="text-muted-foreground"> · <T ns="Audit" k={actionKey(row)} /></span>
                </p>
                <p className="text-xs break-words text-muted-foreground">
                  <T ns="Audit" k={KINDS.has(row.table_name) ? `kind_${row.table_name}` : "kind_other"} />
                  {row.subject ? <>: {row.subject}</> : null}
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
