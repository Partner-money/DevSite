import { LessonForm } from "@/components/admin/LessonForm";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Category, Course } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function NewLessonPage() {
  const supabase = await createSupabaseServerClient();
  const [{ data: categories }, { data: courses }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.from("courses").select("*").order("sort_order", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-zinc-100">Новый урок</h2>
        <p className="text-xs text-zinc-400">
          Сначала сохраните урок (можно как черновик), затем на странице редактирования загрузите
          практические файлы setup.sh, README.md, verify.sh, cleanup.sh или .zip.
        </p>
      </div>

      <LessonForm
        mode="create"
        categories={(categories as Category[]) ?? []}
        courses={(courses as Course[]) ?? []}
      />
    </div>
  );
}
