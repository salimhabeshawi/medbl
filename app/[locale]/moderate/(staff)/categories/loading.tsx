import { Blank, LoadingView } from "@/components/skeletonize";
import { outlineOf } from "@/lib/outline";
import { listCategories } from "@/lib/public/data";
import { CategoriesFrame, CategoryManager } from "./view";

export default async function CategoriesLoading() {
  const categories = await listCategories().catch(() => []);
  return (
    <LoadingView>
      <CategoriesFrame>
        <Blank>
          <CategoryManager categories={outlineOf(categories)} />
        </Blank>
      </CategoriesFrame>
    </LoadingView>
  );
}
