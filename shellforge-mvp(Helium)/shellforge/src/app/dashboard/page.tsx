import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  CircleDashed,
  NotebookPen,
  Play,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { requirePageUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatDateRu } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { user, profile } = await requirePageUser("/dashboard");
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();

  const [publishedCountRes, progressRes, favoritesRes, notesRes, lastLessonRes] =
    await Promise.all([
      supabase
        .from("lessons")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("user_progress")
        .select("lesson_id, status, completed_at, last_opened_at, lessons(id, slug, title, difficulty, category:categories(name))")
        .eq("user_id", user.id)
        .order("last_opened_at", { ascending: false }),
      supabase
        .from("user_favorites")
        .select("lesson_id, created_at, lessons(id, slug, title, summary)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("user_notes")
        .select("lesson_id, content, updated_at, lessons(id, slug, title)")
        .eq("user_id", user.id)
        .neq("content", "")
        .order("updated_at", { ascending: false }),
      profile?.last_lesson_id
        ? supabase
            .from("lessons")
            .select("id, slug, title, summary")
            .eq("id", profile.last_lesson_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const totalPublished = publishedCountRes.count ?? 0;
  const progressRows = (progressRes.data ?? []) as unknown as {
    lesson_id: string;
    status: "in_progress" | "completed";
    completed_at: string | null;
    last_opened_at: string;
    lessons: { id: string; slug: string; title: string } | null;
  }[];
  const completedRows = progressRows.filter((r) => r.status === "completed" && r.lessons);
  const inProgressRows = progressRows.filter((r) => r.status === "in_progress" && r.lessons);
  const favorites = (favoritesRes.data ?? []) as unknown as {
    lesson_id: string;
    lessons: { id: string; slug: string; title: string; summary: string } | null;
  }[];
  const notes = (notesRes.data ?? []) as unknown as {
    lesson_id: string;
    content: string;
    updated_at: string;
    lessons: { id: string; slug: string; title: string } | null;
  }[];

  const completionPct =
    totalPublished > 0 ? Math.min(100, Math.round((completedRows.length / totalPublished) * 100)) : 0;
  const lastLesson = lastLessonRes.data as { slug: string; title: string; summary: string } | null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Личный кабинет</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {profile?.full_name || user.email} · роль:{" "}
            <span className="font-mono text-zinc-200">{profile?.role ?? "student"}</span>
          </p>
        </div>
        <Link href="/lessons">
          <Button variant="secondary" size="sm">
            Открыть каталог <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      {sp.error === "forbidden" && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          Доступ к административной панели разрешён только пользователям с серверной ролью admin.
        </div>
      )}

      {/* Continue card */}
      {lastLesson && (
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-400">
              <Play className="h-3.5 w-3.5" />
              Последний просмотренный урок
            </div>
            <h2 className="text-lg font-semibold text-zinc-100">{lastLesson.title}</h2>
            {lastLesson.summary && (
              <p className="text-xs text-zinc-400">{lastLesson.summary}</p>
            )}
          </div>
          <Link href={`/lessons/${lastLesson.slug}`} className="shrink-0">
            <Button variant="primary">Продолжить</Button>
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line-subtle bg-surface-1 p-5">
          <div className="text-xs text-zinc-400">Общий прогресс</div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-400">
            {completionPct}%
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl border border-line-subtle bg-surface-1 p-5">
          <div className="text-xs text-zinc-400">Пройдено уроков</div>
          <div className="mt-2 font-mono text-2xl font-bold text-zinc-100">
            {completedRows.length} <span className="text-sm text-zinc-500">/ {totalPublished}</span>
          </div>
        </div>
        <div className="rounded-xl border border-line-subtle bg-surface-1 p-5">
          <div className="text-xs text-zinc-400">В процессе</div>
          <div className="mt-2 font-mono text-2xl font-bold text-sky-400">
            {inProgressRows.length}
          </div>
        </div>
        <div className="rounded-xl border border-line-subtle bg-surface-1 p-5">
          <div className="text-xs text-zinc-400">В избранном</div>
          <div className="mt-2 font-mono text-2xl font-bold text-amber-400">
            {favorites.length}
          </div>
        </div>
      </div>

      {/* Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-line-subtle bg-surface-1 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <CircleDashed className="h-4 w-4 text-sky-400" />
            Незавершённые уроки
          </h2>
          {inProgressRows.length === 0 ? (
            <p className="text-xs text-zinc-500">Нет уроков в процессе.</p>
          ) : (
            <ul className="space-y-2">
              {inProgressRows.map((row) => (
                <li key={row.lesson_id}>
                  <Link
                    href={`/lessons/${row.lessons!.slug}`}
                    className="flex items-center justify-between rounded-lg border border-line-subtle bg-surface-2/40 px-3 py-2 text-sm text-zinc-200 hover:border-line-strong"
                  >
                    <span className="truncate">{row.lessons!.title}</span>
                    <span className="ml-2 shrink-0 text-[11px] text-zinc-500">
                      {formatDateRu(row.last_opened_at)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3 rounded-xl border border-line-subtle bg-surface-1 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Пройденные уроки
          </h2>
          {completedRows.length === 0 ? (
            <p className="text-xs text-zinc-500">Вы пока не отметили ни одного пройденного урока.</p>
          ) : (
            <ul className="space-y-2">
              {completedRows.map((row) => (
                <li key={row.lesson_id}>
                  <Link
                    href={`/lessons/${row.lessons!.slug}`}
                    className="flex items-center justify-between rounded-lg border border-line-subtle bg-surface-2/40 px-3 py-2 text-sm text-zinc-200 hover:border-line-strong"
                  >
                    <span className="truncate">{row.lessons!.title}</span>
                    <Badge className="ml-2 shrink-0 border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-300">
                      Пройдено
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3 rounded-xl border border-line-subtle bg-surface-1 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <Bookmark className="h-4 w-4 text-amber-400" />
            Избранные уроки
          </h2>
          {favorites.length === 0 ? (
            <p className="text-xs text-zinc-500">Добавляйте важные уроки в избранное для быстрого доступа.</p>
          ) : (
            <ul className="space-y-2">
              {favorites.filter((f) => f.lessons).map((fav) => (
                <li key={fav.lesson_id}>
                  <Link
                    href={`/lessons/${fav.lessons!.slug}`}
                    className="block rounded-lg border border-line-subtle bg-surface-2/40 px-3 py-2 text-sm text-zinc-200 hover:border-line-strong"
                  >
                    {fav.lessons!.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3 rounded-xl border border-line-subtle bg-surface-1 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <NotebookPen className="h-4 w-4 text-emerald-400" />
            Личные заметки
          </h2>
          {notes.length === 0 ? (
            <p className="text-xs text-zinc-500">Ваши сохранённые заметки к урокам появятся здесь.</p>
          ) : (
            <ul className="space-y-2">
              {notes.filter((n) => n.lessons).map((note) => (
                <li key={note.lesson_id}>
                  <Link
                    href={`/lessons/${note.lessons!.slug}`}
                    className="block rounded-lg border border-line-subtle bg-surface-2/40 p-3 hover:border-line-strong"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-200">{note.lessons!.title}</span>
                      <span className="text-zinc-500">{formatDateRu(note.updated_at)}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 font-mono text-[11px] text-zinc-400">
                      {note.content}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
