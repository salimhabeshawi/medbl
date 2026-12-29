import { Blank, LoadingView } from "@/components/skeletonize";
import { SignupView } from "./view";

export default function Loading() {
  return (
    <LoadingView>
      <Blank className="contents">
        <SignupView />
      </Blank>
    </LoadingView>
  );
}
