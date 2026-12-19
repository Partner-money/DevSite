"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Badge } from "@/components/ui/Badge";
import { cn, DIFFICULTY_META, slugify } from "@/lib/utils";
import type { Category, Course, Difficulty } from "@/types/database";

export function CourseManager({
  initialCourses,
  categories,
}: {
  initialCourses: Course[];
  categories: Category[];
}) {
  const router = useRouter();
  const [courses, setCourses] = useState(initialCourses);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("10");
  const [isPublished, setIsPublished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug || slugify(title),
          category_id: categoryId,
          difficulty,
          subtitle: subtitle || null,
          description,
          sort_order: Number(sortOrder) || 0,
          is_published: isPublished,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Не удалось создать курс.");
        return;
      }
      setCourses((prev) => [...prev, data.course as Course]);
      setTitle("");
      setSlug("");
      setSubtitle("");
      setDescription("");
      setIsPublished(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(course: Course) {
    setError(null);
    const res = await fetch(`/api/admin/courses/${course.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !course.is_published }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Не удалось обновить статус курса.");
      return;
    }
    const { course: updated } = await res.json();
    setCourses((prev) => prev.map((c) => (c.id === course.id ? (updated as Course) : c)));
    router.refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Удалить курс? Уроки останутся, но станут отдельными (course_id = null).")) return;
    setError(null);
    const res = await fetch(`/api/admin/courses/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Ошибка удаления курса.");
      return;
    }
    setCourses((prev) => prev.filter((c) => c.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-xl border border-line-subtle bg-surface-1 p-5"
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Input
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slug) setSlug(slugify(e.target.value));
            }}
            placeholder="Название курса"
          />
          <Input
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="linux-networking"
            className="font-mono text-xs"
          />
          <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            >
              <option value="beginner">Начальный</option>
              <option value="intermediate">Средний</option>
              <option value="advanced">Продвинутый</option>
            </Select>
            <Input
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              placeholder="Порядок"
            />
          </div>
        </div>
        <Input
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Короткий подзаголовок"
        />
        <Textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Описание маршрута обучения"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="rounded border-line-strong bg-surface-2"
            />
            Опубликовать сразу
          </label>
          <Button type="submit" variant="primary" size="sm" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Создать курс
          </Button>
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="divide-y divide-line-subtle overflow-hidden rounded-xl border border-line-subtle bg-surface-1">
        {courses.map((course) => {
          const diff = DIFFICULTY_META[course.difficulty];
          return (
            <div key={course.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-zinc-100">{course.title}</span>
                  <Badge className={cn("text-[10px]", diff.className)}>{diff.label}</Badge>
                  <Badge
                    className={
                      course.is_published
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-[10px]"
                        : "text-zinc-400 text-[10px]"
                    }
                  >
                    {course.is_published ? "Опубликован" : "Черновик"}
                  </Badge>
                </div>
                <p className="mt-1 font-mono text-xs text-zinc-500">
                  /courses/{course.slug} · порядок #{course.sort_order}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => togglePublish(course)}>
                  {course.is_published ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Скрыть
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Опубликовать
                    </>
                  )}
                </Button>
                <Button variant="danger" size="sm" onClick={() => handleDelete(course.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
