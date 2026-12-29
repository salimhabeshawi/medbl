import { Blank, LoadingView } from "@/components/skeletonize";
import { ForgotPasswordView } from "./view";

export default function Loading() {
  return (
    <LoadingView>
      <Blank className="contents">
        <ForgotPasswordView />
      </Blank>
    </LoadingView>
  );
}
