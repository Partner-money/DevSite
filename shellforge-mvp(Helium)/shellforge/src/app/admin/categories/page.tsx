import { CategoryManager } from "@/components/admin/CategoryManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const supabase = await createSupabaseServerClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-zinc-100">Категории</h2>
      <CategoryManager initialCategories={(categories as Category[]) ?? []} />
    </div>
  );
}
