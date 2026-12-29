import { Blank, LoadingView } from "@/components/skeletonize";
import { ResetPasswordView } from "./view";

export default function Loading() {
  return (
    <LoadingView>
      <Blank className="contents">
        <ResetPasswordView />
      </Blank>
    </LoadingView>
  );
}
