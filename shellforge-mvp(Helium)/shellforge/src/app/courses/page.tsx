import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { getPublishedCourses } from "@/lib/queries";
import { cn, DIFFICULTY_META } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const courses = await getPublishedCourses();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Курсы</h1>
        <p className="text-sm text-zinc-400">
          Структурированные маршруты с последовательными уроками и практическими сценариями.
        </p>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface-1 p-10 text-center text-sm text-zinc-500">
          Опубликованных курсов пока нет.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const diff = DIFFICULTY_META[course.difficulty];
            return (
              <Link
                key={course.id}
                href={`/courses/${course.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-line-subtle bg-surface-1 p-5 transition-colors hover:border-line-strong hover:bg-surface-2/70"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="font-mono text-[10px] uppercase">
                      {course.category?.name ?? "Курс"}
                    </Badge>
                    <Badge className={cn("text-[10px]", diff.className)}>{diff.label}</Badge>
                  </div>
                  <h2 className="mt-3 text-base font-semibold text-zinc-100 group-hover:text-emerald-300">
                    {course.title}
                  </h2>
                  {course.subtitle && (
                    <p className="mt-1 text-xs font-medium text-zinc-400">{course.subtitle}</p>
                  )}
                  {course.description && (
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-500">
                      {course.description}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line-subtle pt-3 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-emerald-400" />
                    {course.lesson_count} урок(ов)
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-zinc-600 group-hover:translate-x-0.5 group-hover:text-emerald-400" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
