"use client";

import type { CategoryRecord } from "@/components/category-manager";
import { Blank } from "@/components/skeletonize";
import { useStaff } from "@/components/staff-context";
import { GlanceView } from "@/components/super-admin-glance-view";
import { OverviewView } from "./view";

export function OverviewSkeleton({ categories }: { categories: CategoryRecord[] }) {
  const { isSuperAdmin, pendingSubmissions, openReports } = useStaff();
  const pending = { pendingSubmissions, openReports };
  return (
    <Blank>
      <OverviewView
        {...pending}
        categories={categories}
        glance={isSuperAdmin ? <GlanceView {...pending} moderators={0} newUsers={0} /> : null}
      />
    </Blank>
  );
}
