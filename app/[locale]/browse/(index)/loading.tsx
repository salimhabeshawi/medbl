import { Blank, LoadingView, StoredPageLoading } from "@/components/skeletonize";
import { BrowseView } from "./view";

export default function Loading() {
  return (
    <StoredPageLoading>
      <LoadingView>
        <Blank>
          <BrowseView />
        </Blank>
      </LoadingView>
    </StoredPageLoading>
  );
}
