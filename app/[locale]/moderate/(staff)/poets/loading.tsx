"use client";

import { useSearchParams } from "next/navigation";
import { recallShape } from "@/components/remembered-shape";
import { Blank, LoadingBlock, LoadingView } from "@/components/skeletonize";
import type { StaffPoet } from "@/lib/removal";
import { poetFilter } from "./filter";
import { PoetList, PoetsFrame } from "./view";

export default function StaffPoetsLoading() {
  const params = useSearchParams();
  // A narrowed list has a length only the server knows.
  const poets = params.size === 0 ? recallShape<StaffPoet[]>("staff-poets") : undefined;
  return (
    <LoadingView>
      <PoetsFrame q={params.get("q") ?? ""} filter={poetFilter(params.get("show"))}>
        {poets ? (
          <Blank><PoetList poets={poets} q="" filter="all" page={1} /></Blank>
        ) : (
          <LoadingBlock />
        )}
      </PoetsFrame>
    </LoadingView>
  );
}
