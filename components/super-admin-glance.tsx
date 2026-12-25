import Link from "next/link";
import { ArrowRight, ChartLine, UsersRound } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { T } from "@/components/i18n/localized";
import { createClient } from "@/lib/supabase/server";
import { todayInAddis } from "@/lib/stats/range";

/** "Today at a glance" and shortcuts, on the super admin's overview only. */
export async function SuperAdminGlance({
  pendingSubmissions,
  openReports,
}: {
  pendingSubmissions: number | null;
  openReports: number | null;
}) {
  const supabase = await createClient();
  const [moderators, newUsers] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .in("role", ["moderator", "admin"]),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .gte("created_at", `${todayInAddis()}T00:00:00+03:00`),
  ]);

  const figures = [
    { key: "glancePending", value: pendingSubmissions },
    { key: "glanceReports", value: openReports },
    { key: "glanceModerators", value: moderators.count },
    { key: "glanceNewUsers", value: newUsers.count },
  ];
  const shortcuts = [
    { href: "/moderate/admins", title: "adminsTab", hint: "adminsHint", icon: UsersRound },
    { href: "/moderate/stats", title: "statsTab", hint: "statsHint", icon: ChartLine },
  ];

  return (
    <section aria-labelledby="glance-heading" className="mb-8">
      <h3 id="glance-heading" className="mb-3 text-lg font-semibold">
        <T ns="Moderate" k="glanceTitle" />
      </h3>
      <Card className="border-border shadow-none">
        <CardContent className="p-0">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 p-5 sm:grid-cols-4">
            {figures.map((figure) => (
              <div key={figure.key} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-sm text-muted-foreground">
                  <T ns="Moderate" k={figure.key} />
                </dt>
                <dd className="text-3xl font-semibold">{figure.value ?? "–"}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {shortcuts.map(({ href, title, hint, icon: Icon }) => (
          <Link key={href} href={href}>
            <Card className="content-card h-full border-primary/15">
              <CardContent className="flex items-center gap-4 p-5">
                <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium"><T ns="Moderate" k={title} /></p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    <T ns="Moderate" k={hint} />
                  </p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
