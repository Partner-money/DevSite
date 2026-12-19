import { Suspense } from "react";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { LessonCard } from "@/components/catalog/LessonCard";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { getCatalogLessons, getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function LessonsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; difficulty?: string; topic?: string }>;
}) {
  const params = await searchParams;
  const [{ user }, categories] = await Promise.all([
    getCurrentUserAndProfile(),
    getCategories(),
  ]);

  const { lessons, availableTopics } = await getCatalogLessons(params, user?.id ?? null);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Каталог уроков</h1>
        <p className="text-sm text-zinc-400">
          Бесплатный доступ ко всем опубликованным разборам, конспектам и практическим сценариям.
        </p>
      </div>

      <Suspense fallback={<div className="h-20 rounded-xl border border-line-subtle bg-surface-1" />}>
        <CatalogFilters categories={categories} availableTopics={availableTopics} />
      </Suspense>

      <div className="text-xs text-zinc-500">
        Найдено уроков: <span className="font-mono text-zinc-300">{lessons.length}</span>
      </div>

      {lessons.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface-1 p-10 text-center text-sm text-zinc-400">
          По выбранным критериям уроки не найдены. Попробуйте изменить фильтры или строку поиска.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lessons.map((lesson) => (
            <LessonCard key={lesson.id} lesson={lesson} />
          ))}
        </div>
      )}
    </div>
  );
}
