import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  FileCode2,
  CircleDashed,
  ArrowUpRight,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn, DIFFICULTY_META } from "@/lib/utils";
import type { LessonWithMeta } from "@/types/database";

export function LessonCard({ lesson }: { lesson: LessonWithMeta }) {
  const diff = DIFFICULTY_META[lesson.difficulty];

  return (
    <Link
      href={`/lessons/${lesson.slug}`}
      className="group flex flex-col justify-between rounded-xl border border-line-subtle bg-surface-1 p-5 transition-all hover:border-line-strong hover:bg-surface-2/80"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {lesson.category && (
              <Badge className="font-mono text-[11px] uppercase tracking-wider text-zinc-200">
                {lesson.category.name}
              </Badge>
            )}
            <Badge className={cn("text-[11px]", diff.className)}>{diff.label}</Badge>
          </div>

          <div className="flex items-center gap-1.5">
            {lesson.is_favorite && (
              <Bookmark className="h-4 w-4 fill-amber-400 text-amber-400" aria-label="В избранном" />
            )}
            {lesson.progress_status === "completed" && (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-label="Пройдено" />
            )}
            {lesson.progress_status === "in_progress" && (
              <CircleDashed className="h-4 w-4 text-sky-400" aria-label="В процессе" />
            )}
          </div>
        </div>

        <h3 className="mt-3 flex items-start justify-between gap-2 text-base font-semibold leading-snug text-zinc-100 group-hover:text-emerald-300 transition-colors">
          <span>{lesson.title}</span>
          <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-400" />
        </h3>

        {lesson.summary && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-400">
            {lesson.summary}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3 text-xs text-zinc-500">
        <div className="flex items-center gap-3">
          {lesson.duration_minutes ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {lesson.duration_minutes} мин
            </span>
          ) : null}
          {lesson.attachment_count ? (
            <span className="inline-flex items-center gap-1 text-emerald-400/90">
              <FileCode2 className="h-3.5 w-3.5" />
              {lesson.attachment_count} файл(ов)
            </span>
          ) : null}
        </div>

        {lesson.topics.length > 0 && (
          <div className="flex flex-wrap gap-1.5 font-mono text-[11px] text-zinc-500">
            {lesson.topics.slice(0, 3).map((t) => (
              <span key={t}>#{t}</span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
