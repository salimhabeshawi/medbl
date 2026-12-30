"use client";

import { Blank } from "@/components/skeletonize";
import { useStaff } from "@/components/staff-context";
import { GlanceView } from "@/components/super-admin-glance-view";
import { recallShape } from "@/components/remembered-shape";
import { OverviewView, type RepeatCounts } from "./view";

export function OverviewSkeleton() {
  const { isSuperAdmin, pendingSubmissions, openReports } = useStaff();
  return (
    <Blank>
      <OverviewView
        pendingSubmissions={pendingSubmissions}
        openReports={openReports}
        repeats={recallShape<RepeatCounts>("overview-repeats") ?? { waiting: 0, published: 0 }}
        glance={isSuperAdmin ? <GlanceView moderators={0} newUsers={0} /> : null}
      />
    </Blank>
  );
}
