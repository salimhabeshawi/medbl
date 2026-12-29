import { createClient } from "@/lib/supabase/server";
import type { CategoryRecord } from "@/components/category-manager";
import { SuperAdminGlance } from "@/components/super-admin-glance";
import { getCurrentRole } from "@/lib/auth/roles";
import { RememberShape } from "@/components/remembered-shape";
import { OverviewView, type RepeatCounts } from "./view";

export const metadata = { title: "Moderation" };

async function count(
  query: PromiseLike<{ count: number | null; error: unknown }>,
) {
  const result = await query;
  return result.error ? null : (result.count ?? 0);
}

export default async function ModerateOverviewPage() {
  const supabase = await createClient();

  const [role, pendingSubmissions, openReports] = await Promise.all([
    getCurrentRole(),
    count(
      supabase
        .from("poem_submissions")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
    ),
    count(
      supabase
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("status", "open"),
    ),
  ]);
  const { data: repeatRows } = await supabase.rpc("count_repeats");
  const repeats: RepeatCounts = {
    waiting: Number(repeatRows?.[0]?.waiting ?? 0),
    published: Number(repeatRows?.[0]?.published ?? 0),
  };
  const { data: categoryRows } = await supabase
    .from("categories")
    .select("id, name_am, name_en, slug, description_am")
    .order("name_en");

  return (
    <>
    <RememberShape id="overview-repeats" shape={repeats} />
    <OverviewView
      repeats={repeats}
      pendingSubmissions={pendingSubmissions}
      openReports={openReports}
      categories={(categoryRows ?? []) as CategoryRecord[]}
      glance={
        role === "super_admin" ? (
          <SuperAdminGlance pendingSubmissions={pendingSubmissions} openReports={openReports} />
        ) : null
      }
    />
    </>
  );
}
