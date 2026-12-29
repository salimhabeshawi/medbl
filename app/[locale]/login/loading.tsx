import { Blank, LoadingView } from "@/components/skeletonize";
import { LoginView } from "./view";

export default function Loading() {
  return (
    <LoadingView>
      <Blank className="contents">
        <LoginView />
      </Blank>
    </LoadingView>
  );
}
