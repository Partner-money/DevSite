import Link from "next/link";
import { Plus, Pencil, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn, DIFFICULTY_META, formatDateRu } from "@/lib/utils";
import type { Lesson } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminLessonsPage() {
  const supabase = await createSupabaseServerClient();
  const [{ data: lessonsData }, { count: coursesCount }, { count: attachmentsCount }] =
    await Promise.all([
      supabase
        .from("lessons")
        .select("*, category:categories(name), course:courses(id, slug, title)")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
      supabase.from("courses").select("id", { count: "exact", head: true }),
      supabase.from("lesson_attachments").select("id", { count: "exact", head: true }),
    ]);

  const lessons = (lessonsData as Lesson[]) ?? [];
  const published = lessons.filter((l) => l.status === "published").length;
  const drafts = lessons.length - published;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-line-subtle bg-surface-1 p-4">
          <div className="text-xs text-zinc-500">Опубликовано</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">{published}</div>
        </div>
        <div className="rounded-xl border border-line-subtle bg-surface-1 p-4">
          <div className="text-xs text-zinc-500">Черновики</div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-400">{drafts}</div>
        </div>
        <div className="rounded-xl border border-line-subtle bg-surface-1 p-4">
          <div className="text-xs text-zinc-500">Курсы</div>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-100">{coursesCount ?? 0}</div>
        </div>
        <div className="rounded-xl border border-line-subtle bg-surface-1 p-4">
          <div className="text-xs text-zinc-500">Файлов практики</div>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-100">
            {attachmentsCount ?? 0}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-100">Уроки</h2>
        <Link href="/admin/lessons/new">
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4" />
            Новый урок
          </Button>
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line-subtle bg-surface-1">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="border-b border-line-subtle bg-surface-2/60 text-xs uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="px-4 py-3">Урок</th>
              <th className="px-4 py-3">Категория</th>
              <th className="px-4 py-3">Сложность</th>
              <th className="px-4 py-3">Статус</th>
              <th className="px-4 py-3">Обновлён</th>
              <th className="px-4 py-3 text-right">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-subtle">
            {lessons.map((lesson) => {
              const diff = DIFFICULTY_META[lesson.difficulty];
              return (
                <tr key={lesson.id} className="hover:bg-surface-2/40">
                  <td className="px-4 py-3">
                    <div className="font-medium text-zinc-100">{lesson.title}</div>
                    <div className="font-mono text-[11px] text-zinc-500">
                      /{lesson.slug} · порядок #{lesson.sort_order}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-300">
                    {lesson.category?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={cn("text-[10px]", diff.className)}>{diff.label}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      className={
                        lesson.status === "published"
                          ? "border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-300"
                          : "border-amber-500/30 bg-amber-500/10 text-[10px] text-amber-300"
                      }
                    >
                      {lesson.status === "published" ? "Опубликован" : "Черновик"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {formatDateRu(lesson.updated_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/lessons/${lesson.slug}`}
                        className="rounded-md border border-line-subtle p-1.5 text-zinc-400 hover:bg-surface-2 hover:text-zinc-100"
                        title="Открыть страницу урока"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/admin/lessons/${lesson.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-line-subtle bg-surface-2 px-2.5 py-1 text-xs text-zinc-200 hover:border-emerald-500/40"
                      >
                        <Pencil className="h-3 w-3" />
                        Ред.
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
            {lessons.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-zinc-500">
                  Уроки ещё не созданы.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
