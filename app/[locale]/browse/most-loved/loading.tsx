import { PoemListingSkeleton } from "@/components/poem-listing";
import { LoadingView } from "@/components/skeletonize";
import { listing } from "./view";

export default function Loading() {
  return (
    <LoadingView>
      <PoemListingSkeleton {...listing} />
    </LoadingView>
  );
}
