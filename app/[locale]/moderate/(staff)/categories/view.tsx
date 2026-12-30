import { CategoryManager } from "@/components/category-manager";
import { DashboardHeader } from "@/components/dashboard/parts";
import { T } from "@/components/i18n/localized";

/** Heading of the categories, shared by the page and its loading state. */
export function CategoriesFrame({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <DashboardHeader
        title={<T ns="Moderate" k="categoriesTab" />}
        intro={<T ns="Moderate" k="categoryRegistryDesc" />}
      />
      {children}
    </div>
  );
}

export { CategoryManager };
