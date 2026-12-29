"use client";

import { recallShape } from "@/components/remembered-shape";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
import { AuditFrame, AuditList, type AuditRow } from "./view";

export default function AuditLoading() {
  const rows = recallShape<AuditRow[]>("audit");
  return (
    <LoadingView>
      <AuditFrame>
        {rows ? <Blank><AuditList rows={rows} /></Blank> : <LoadingBlock />}
      </AuditFrame>
    </LoadingView>
  );
}
