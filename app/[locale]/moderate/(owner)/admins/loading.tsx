"use client";

import { ModeratorManager } from "@/components/moderator-manager";
import { recallShape } from "@/components/remembered-shape";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
import type { ModeratorRow } from "@/lib/admin-users";
import { AdminsFrame } from "./view";

export default function AdminsLoading() {
  const moderators = recallShape<ModeratorRow[]>("moderators");
  return (
    <LoadingView>
      <AdminsFrame>
        {moderators ? (
          <Blank><ModeratorManager moderators={moderators} /></Blank>
        ) : (
          <LoadingBlock />
        )}
      </AdminsFrame>
    </LoadingView>
  );
}
