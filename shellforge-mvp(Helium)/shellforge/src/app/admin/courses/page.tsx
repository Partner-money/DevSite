import { CourseManager } from "@/components/admin/CourseManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Category, Course } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCoursesPage() {
  const supabase = await createSupabaseServerClient();
  const [{ data: courses }, { data: categories }] = await Promise.all([
    supabase.from("courses").select("*").order("sort_order", { ascending: true }),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
  ]);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-zinc-100">Курсы и порядок</h2>
      <CourseManager
        initialCourses={(courses as Course[]) ?? []}
        categories={(categories as Category[]) ?? []}
      />
    </div>
  );
}
