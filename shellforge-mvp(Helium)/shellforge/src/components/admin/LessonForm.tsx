"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, Loader2, Save, Trash2, Code } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { MarkdownViewer } from "@/components/lesson/MarkdownViewer";
import { YouTubeEmbed } from "@/components/lesson/YouTubeEmbed";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { slugify } from "@/lib/utils";
import type { Category, Course, Difficulty, Lesson, LessonStatus } from "@/types/database";

interface LessonFormProps {
  mode: "create" | "edit";
  initialLesson?: Lesson;
  categories: Category[];
  courses: Course[];
}

export function LessonForm({ mode, initialLesson, categories, courses }: LessonFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialLesson?.title ?? "");
  const [slug, setSlug] = useState(initialLesson?.slug ?? "");
  const [categoryId, setCategoryId] = useState(
    initialLesson?.category_id ?? categories[0]?.id ?? ""
  );
  const [courseId, setCourseId] = useState(initialLesson?.course_id ?? "");
  const [summary, setSummary] = useState(initialLesson?.summary ?? "");
  const [topicsInput, setTopicsInput] = useState((initialLesson?.topics ?? []).join(", "));
  const [difficulty, setDifficulty] = useState<Difficulty>(
    initialLesson?.difficulty ?? "beginner"
  );
  const [status, setStatus] = useState<LessonStatus>(initialLesson?.status ?? "draft");
  const [sortOrder, setSortOrder] = useState(String(initialLesson?.sort_order ?? 0));
  const [durationMinutes, setDurationMinutes] = useState(
    initialLesson?.duration_minutes != null ? String(initialLesson.duration_minutes) : ""
  );
  const [youtubeUrl, setYoutubeUrl] = useState(initialLesson?.youtube_url ?? "");
  const [contentMarkdown, setContentMarkdown] = useState(initialLesson?.content_markdown ?? "");
  const [labGoal, setLabGoal] = useState(initialLesson?.lab_goal ?? "");
  const [labDirectory, setLabDirectory] = useState(initialLesson?.lab_directory ?? "");
  const [labInstructions, setLabInstructions] = useState(initialLesson?.lab_instructions ?? "");

  const [previewMd, setPreviewMd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const previewVideoId = extractYouTubeVideoId(youtubeUrl);

  async function handleMarkdownFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.(md|markdown|txt)$/i.test(file.name)) {
      setError("Для импорта конспекта выберите файл .md или .txt");
      return;
    }
    const text = await file.text();
    setContentMarkdown(text);
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);

    const topics = topicsInput
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const payload = {
      title,
      slug,
      category_id: categoryId,
      course_id: courseId || null,
      summary,
      topics,
      difficulty,
      status,
      sort_order: Number(sortOrder) || 0,
      duration_minutes: durationMinutes ? Number(durationMinutes) : null,
      youtube_url: youtubeUrl.trim() || null,
      content_markdown: contentMarkdown,
      lab_goal: labGoal.trim() || null,
      lab_directory: labDirectory.trim() || null,
      lab_instructions: labInstructions.trim() || null,
    };

    try {
      const endpoint =
        mode === "create"
          ? "/api/admin/lessons"
          : `/api/admin/lessons/${initialLesson!.id}`;
      const res = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Ошибка сохранения урока.");
        return;
      }

      if (mode === "create") {
        router.push(`/admin/lessons/${data.lesson.id}`);
        router.refresh();
      } else {
        setSavedMsg("Изменения сохранены.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!initialLesson) return;
    if (!confirm(`Удалить урок «${initialLesson.title}» и все его прикреплённые файлы?`)) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/lessons/${initialLesson.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Ошибка удаления.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 rounded-xl border border-line-subtle bg-surface-1 p-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">Название урока</label>
          <Input
            required
            value={title}
            onChange={(e) => {
              const val = e.target.value;
              setTitle(val);
              if (mode === "create" && !slug) setSlug(slugify(val));
            }}
            placeholder="Например: Поиск файлов и диагностика сбоев с помощью find"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">URL-slug</label>
          <Input
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="find-troubleshooting"
            className="font-mono text-xs"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">Статус публикации</label>
          <Select value={status} onChange={(e) => setStatus(e.target.value as LessonStatus)}>
            <option value="draft">Черновик (виден только админу)</option>
            <option value="published">Опубликован</option>
          </Select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">Категория</label>
          <Select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">Курс (необязательно)</label>
          <Select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            <option value="">Отдельный урок (без курса)</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">Сложность</label>
          <Select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
          >
            <option value="beginner">Начальный</option>
            <option value="intermediate">Средний</option>
            <option value="advanced">Продвинутый</option>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">Порядок</label>
            <Input
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">Длит. (мин)</label>
            <Input
              type="number"
              min={0}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder="30"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">Краткое описание</label>
          <Textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="О чём этот урок и какую реальную задачу научит решать..."
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">
            Темы / теги (через запятую)
          </label>
          <Input
            value={topicsInput}
            onChange={(e) => setTopicsInput(e.target.value)}
            placeholder="find, permissions, logs, troubleshooting"
            className="font-mono text-xs"
          />
        </div>
      </div>

      {/* YouTube */}
      <div className="space-y-3 rounded-xl border border-line-subtle bg-surface-1 p-5">
        <label className="block text-sm font-semibold text-zinc-100">Видеоурок (YouTube)</label>
        <Input
          value={youtubeUrl}
          onChange={(e) => setYoutubeUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=... или https://youtu.be/..."
        />
        {youtubeUrl && !previewVideoId && (
          <p className="text-xs text-amber-400">
            Ссылка не распознана как корректный URL YouTube.
          </p>
        )}
        {previewVideoId && (
          <div className="max-w-md pt-1">
            <YouTubeEmbed videoId={previewVideoId} title={title || "Превью"} />
          </div>
        )}
      </div>

      {/* Markdown notes */}
      <div className="space-y-3 rounded-xl border border-line-subtle bg-surface-1 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-sm font-semibold text-zinc-100">Конспект (Markdown)</label>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer rounded-md border border-line-subtle bg-surface-2 px-2.5 py-1 text-xs text-zinc-300 hover:bg-surface-3">
              Импорт .md
              <input
                type="file"
                accept=".md,.markdown,.txt"
                onChange={handleMarkdownFileImport}
                className="hidden"
              />
            </label>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPreviewMd((prev) => !prev)}
            >
              {previewMd ? <Code className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {previewMd ? "Редактор" : "Предпросмотр"}
            </Button>
          </div>
        </div>

        {previewMd ? (
          <div className="min-h-[260px] rounded-lg border border-line-subtle bg-surface-0 p-4">
            <MarkdownViewer content={contentMarkdown} />
          </div>
        ) : (
          <Textarea
            value={contentMarkdown}
            onChange={(e) => setContentMarkdown(e.target.value)}
            rows={14}
            className="font-mono text-xs leading-relaxed"
            placeholder={"## Заголовок\n\nТекст конспекта и блоки кода:\n```bash\nfind . -type f -name '*.log'\n```"}
          />
        )}
      </div>

      {/* Practical lab metadata */}
      <div className="space-y-4 rounded-xl border border-line-subtle bg-surface-1 p-5">
        <h2 className="text-sm font-semibold text-zinc-100">Описание практического задания</h2>
        <div>
          <label className="mb-1.5 block text-xs text-zinc-400">Цель практики</label>
          <Textarea
            rows={3}
            value={labGoal}
            onChange={(e) => setLabGoal(e.target.value)}
            placeholder="Что именно должен исследовать и починить учащийся в учебном окружении..."
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-zinc-400">Рекомендуемая учебная директория</label>
          <Input
            value={labDirectory}
            onChange={(e) => setLabDirectory(e.target.value)}
            placeholder="~/shellforge-labs/find-troubleshooting"
            className="font-mono text-xs"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-zinc-400">Инструкция по запуску (Markdown)</label>
          <Textarea
            rows={4}
            value={labInstructions}
            onChange={(e) => setLabInstructions(e.target.value)}
            placeholder={"1. Скачайте setup.sh, verify.sh, cleanup.sh...\n2. Запустите внутри VM или контейнера..."}
            className="font-mono text-xs"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {savedMsg}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="submit" variant="primary" size="lg" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {mode === "create" ? "Создать урок" : "Сохранить изменения"}
        </Button>

        {mode === "edit" && (
          <Button type="button" variant="danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Удалить урок
          </Button>
        )}
      </div>
    </form>
  );
}
