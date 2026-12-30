import type { CategoryRecord } from "@/components/category-manager";
import { createClient } from "@/lib/supabase/server";
import { CategoriesFrame, CategoryManager } from "./view";

export const metadata = { title: "Moderation — categories" };

export default async function ModerateCategoriesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name_am, name_en, slug, description_am")
    .order("name_en");
  return (
    <CategoriesFrame>
      <CategoryManager categories={(data ?? []) as CategoryRecord[]} />
    </CategoriesFrame>
  );
}
