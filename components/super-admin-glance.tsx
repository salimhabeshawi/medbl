import { GlanceView, type GlanceFigures } from "@/components/super-admin-glance-view";
import { createClient } from "@/lib/supabase/server";
import { todayInAddis } from "@/lib/stats/range";

/** Reads the figures that only the super admin's overview shows. */
export async function SuperAdminGlance(
  pending: Pick<GlanceFigures, "pendingSubmissions" | "openReports">,
) {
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
  return <GlanceView {...pending} moderators={moderators.count} newUsers={newUsers.count} />;
}
