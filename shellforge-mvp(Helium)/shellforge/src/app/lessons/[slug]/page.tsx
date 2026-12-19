import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, FolderGit2, Wrench, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { YouTubeEmbed } from "@/components/lesson/YouTubeEmbed";
import { MarkdownViewer } from "@/components/lesson/MarkdownViewer";
import { LabSafetyBanner } from "@/components/lesson/LabSafetyBanner";
import { AttachmentsList } from "@/components/lesson/AttachmentsList";
import { LessonActions } from "@/components/lesson/LessonActions";
import { LessonNotes } from "@/components/lesson/LessonNotes";
import { TrackLastViewed } from "@/components/lesson/TrackLastViewed";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { getLessonDetailBySlug } from "@/lib/queries";
import { cn, DIFFICULTY_META, formatDateRu } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { user, profile } = await getCurrentUserAndProfile();
  const isAdmin = profile?.role === "admin";

  const detail = await getLessonDetailBySlug(slug, user?.id ?? null, isAdmin);
  if (!detail) {
    notFound();
  }

  const { lesson, attachments, progressStatus, isFavorite, noteContent, courseLessons } = detail;
  const diff = DIFFICULTY_META[lesson.difficulty];

  return (
    <div className="space-y-8">
      <TrackLastViewed lessonId={lesson.id} enabled={Boolean(user)} />

      {/* Top breadcrumbs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <Link href="/lessons" className="inline-flex items-center gap-1 hover:text-zinc-200">
            <ArrowLeft className="h-3.5 w-3.5" />
            Каталог
          </Link>
          {lesson.course && (
            <>
              <span>/</span>
              <Link
                href={`/courses/${lesson.course.slug}`}
                className="hover:text-emerald-400"
              >
                {lesson.course.title}
              </Link>
            </>
          )}
        </div>

        {isAdmin && (
          <Link
            href={`/admin/lessons/${lesson.id}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-500/20"
          >
            <Pencil className="h-3 w-3" />
            Редактировать
          </Link>
        )}
      </div>

      {/* Title & metadata */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {lesson.status === "draft" && (
            <Badge className="border-amber-500/40 bg-amber-500/15 text-amber-300">
              Черновик (виден только админу)
            </Badge>
          )}
          {lesson.category && (
            <Badge className="font-mono text-[11px] uppercase tracking-wider text-zinc-200">
              {lesson.category.name}
            </Badge>
          )}
          <Badge className={cn("text-[11px]", diff.className)}>{diff.label}</Badge>
          {lesson.duration_minutes ? (
            <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
              <Clock className="h-3.5 w-3.5" />
              {lesson.duration_minutes} мин
            </span>
          ) : null}
          {lesson.published_at && (
            <span className="text-xs text-zinc-500">
              Обновлено {formatDateRu(lesson.updated_at)}
            </span>
          )}
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
          {lesson.title}
        </h1>

        {lesson.summary && (
          <p className="max-w-3xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            {lesson.summary}
          </p>
        )}

        {lesson.topics.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {lesson.topics.map((topic) => (
              <Link
                key={topic}
                href={`/lessons?topic=${encodeURIComponent(topic)}`}
                className="rounded border border-line-subtle bg-surface-1 px-2 py-0.5 font-mono text-[11px] text-zinc-400 hover:border-emerald-500/40 hover:text-emerald-300"
              >
                #{topic}
              </Link>
            ))}
          </div>
        )}

        <LessonActions
          lessonId={lesson.id}
          isAuthenticated={Boolean(user)}
          initialProgress={progressStatus}
          initialFavorite={isFavorite}
        />
      </header>

      {/* Main layout */}
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8 min-w-0">
          {/* Video */}
          <YouTubeEmbed videoId={lesson.youtube_video_id} title={lesson.title} />

          {/* Lab section */}
          <section id="practice" className="space-y-4">
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-emerald-400" />
              <h2 className="text-xl font-semibold text-zinc-100">Практическое задание</h2>
            </div>

            <LabSafetyBanner labDirectory={lesson.lab_directory} />

            {lesson.lab_goal && (
              <div className="rounded-xl border border-line-subtle bg-surface-1 p-5 space-y-2">
                <h3 className="text-sm font-semibold text-zinc-200">Цель сценария</h3>
                <p className="text-sm leading-relaxed text-zinc-300">{lesson.lab_goal}</p>
              </div>
            )}

            {lesson.lab_instructions && (
              <div className="rounded-xl border border-line-subtle bg-surface-1 p-5">
                <h3 className="mb-2 text-sm font-semibold text-zinc-200">Как запустить</h3>
                <MarkdownViewer content={lesson.lab_instructions} />
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-zinc-200">Файлы для скачивания</h3>
              <AttachmentsList attachments={attachments} />
            </div>
          </section>

          {/* Theory Markdown */}
          <section className="space-y-4 border-t border-line-subtle pt-8">
            <h2 className="text-xl font-semibold text-zinc-100">Конспект урока</h2>
            <MarkdownViewer content={lesson.content_markdown} />
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          <LessonNotes
            lessonId={lesson.id}
            isAuthenticated={Boolean(user)}
            initialContent={noteContent}
          />

          {courseLessons.length > 1 && (
            <div className="rounded-xl border border-line-subtle bg-surface-1 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
                <FolderGit2 className="h-4 w-4 text-emerald-400" />
                Уроки курса
              </div>
              <ol className="space-y-1.5">
                {courseLessons.map((item, idx) => (
                  <li key={item.id}>
                    <Link
                      href={`/lessons/${item.slug}`}
                      className={cn(
                        "block rounded-lg px-2.5 py-2 text-xs transition-colors",
                        item.id === lesson.id
                          ? "bg-emerald-500/10 font-medium text-emerald-300"
                          : "text-zinc-400 hover:bg-surface-2 hover:text-zinc-200"
                      )}
                    >
                      <span className="mr-2 font-mono text-zinc-600">{idx + 1}.</span>
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
