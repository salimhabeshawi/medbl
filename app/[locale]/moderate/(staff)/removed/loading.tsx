"use client";

import { recallShape } from "@/components/remembered-shape";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
import { RemovedFrame, RemovedView, type RemovedData } from "./view";

export default function RemovedLoading() {
  const data = recallShape<RemovedData>("removed");
  return (
    <LoadingView>
      <RemovedFrame>
        {data ? <Blank><RemovedView {...data} /></Blank> : <LoadingBlock />}
      </RemovedFrame>
    </LoadingView>
  );
}
