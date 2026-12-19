import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, CircleDashed, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn, DIFFICULTY_META, isSupabaseConfigured } from "@/lib/utils";
import type { Course, Lesson, ProgressStatus } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!isSupabaseConfigured()) notFound();
  const { slug } = await params;
  const { user, profile } = await getCurrentUserAndProfile();
  const supabase = await createSupabaseServerClient();

  let courseQuery = supabase
    .from("courses")
    .select("*, category:categories(*)")
    .eq("slug", slug);

  if (profile?.role !== "admin") {
    courseQuery = courseQuery.eq("is_published", true);
  }

  const { data: courseData } = await courseQuery.maybeSingle();
  if (!courseData) notFound();
  const course = courseData as Course;

  const { data: lessonsData } = await supabase
    .from("lessons")
    .select("*")
    .eq("course_id", course.id)
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  const lessons = (lessonsData as Lesson[]) ?? [];
  const progressMap = new Map<string, ProgressStatus>();

  if (user && lessons.length > 0) {
    const { data: prog } = await supabase
      .from("user_progress")
      .select("lesson_id, status")
      .eq("user_id", user.id)
      .in("lesson_id", lessons.map((l) => l.id));
    for (const p of prog ?? []) {
      progressMap.set(p.lesson_id, p.status as ProgressStatus);
    }
  }

  const completedCount = lessons.filter((l) => progressMap.get(l.id) === "completed").length;
  const pct = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;
  const diff = DIFFICULTY_META[course.difficulty];

  return (
    <div className="space-y-8">
      <Link href="/courses" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200">
        <ArrowLeft className="h-3.5 w-3.5" />
        Все курсы
      </Link>

      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {course.category && (
            <Badge className="font-mono text-[11px] uppercase">{course.category.name}</Badge>
          )}
          <Badge className={cn("text-[11px]", diff.className)}>{diff.label}</Badge>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">{course.title}</h1>
        {course.description && (
          <p className="max-w-3xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            {course.description}
          </p>
        )}

        {user && lessons.length > 0 && (
          <div className="max-w-md space-y-1.5 rounded-xl border border-line-subtle bg-surface-1 p-4">
            <div className="flex justify-between text-xs text-zinc-400">
              <span>Ваш прогресс по курсу</span>
              <span className="font-mono text-emerald-400">
                {completedCount}/{lessons.length} ({pct}%)
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-100">Программа курса</h2>
        {lessons.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong bg-surface-1 p-6 text-sm text-zinc-500">
            В этот курс пока не добавлены опубликованные уроки.
          </p>
        ) : (
          <ol className="divide-y divide-line-subtle overflow-hidden rounded-xl border border-line-subtle bg-surface-1">
            {lessons.map((lesson, idx) => {
              const st = progressMap.get(lesson.id);
              return (
                <li key={lesson.id}>
                  <Link
                    href={`/lessons/${lesson.slug}`}
                    className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-surface-2/60"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="mt-0.5 font-mono text-xs text-zinc-500">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-zinc-100">{lesson.title}</span>
                          {st === "completed" && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                          )}
                          {st === "in_progress" && (
                            <CircleDashed className="h-4 w-4 shrink-0 text-sky-400" />
                          )}
                        </div>
                        {lesson.summary && (
                          <p className="mt-1 line-clamp-1 text-xs text-zinc-500">
                            {lesson.summary}
                          </p>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
