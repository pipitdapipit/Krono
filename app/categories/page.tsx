import { AppShell } from "@/components/AppShell";
import { CategoryManager } from "@/components/CategoryManager";

export default function CategoriesPage() {
  return (
    <AppShell active="categories">
      <CategoryManager />
    </AppShell>
  );
}
