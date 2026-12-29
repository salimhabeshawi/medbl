"use client";

import { recallShape } from "@/components/remembered-shape";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
import type { RepeatPair } from "@/lib/repeats";
import { PairList, RepeatsFrame } from "./view";

export default function RepeatsLoading() {
  const pairs = recallShape<RepeatPair[]>("repeat-pairs");
  return (
    <LoadingView>
      <RepeatsFrame>
        {pairs?.length ? <Blank><PairList pairs={pairs} page={1} /></Blank> : <LoadingBlock />}
      </RepeatsFrame>
    </LoadingView>
  );
}
