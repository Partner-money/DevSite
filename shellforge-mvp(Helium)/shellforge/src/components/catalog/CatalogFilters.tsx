"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import type { Category } from "@/types/database";

interface CatalogFiltersProps {
  categories: Category[];
  availableTopics: string[];
}

export function CatalogFilters({ categories, availableTopics }: CatalogFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const currentCategory = searchParams.get("category") ?? "";
  const currentDifficulty = searchParams.get("difficulty") ?? "";
  const currentTopic = searchParams.get("topic") ?? "";

  function applyParams(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v.trim()) {
        params.set(k, v.trim());
      } else {
        params.delete(k);
      }
    }
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/lessons?${qs}` : "/lessons");
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyParams({ q: query });
  }

  function clearAll() {
    setQuery("");
    startTransition(() => {
      router.push("/lessons");
    });
  }

  const hasFilters = Boolean(
    searchParams.get("q") || currentCategory || currentDifficulty || currentTopic
  );

  return (
    <div className="rounded-xl border border-line-subtle bg-surface-1 p-4">
      <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <form onSubmit={handleSearchSubmit} className="relative flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск: find, docker, права..."
              className="pl-9"
              aria-label="Поиск уроков"
            />
          </div>
          <Button type="submit" variant="secondary" disabled={isPending}>
            Найти
          </Button>
        </form>

        <Select
          value={currentCategory}
          onChange={(e) => applyParams({ category: e.target.value })}
          aria-label="Фильтр по категории"
        >
          <option value="">Все категории</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </Select>

        <Select
          value={currentDifficulty}
          onChange={(e) => applyParams({ difficulty: e.target.value })}
          aria-label="Фильтр по сложности"
        >
          <option value="">Любая сложность</option>
          <option value="beginner">Начальный</option>
          <option value="intermediate">Средний</option>
          <option value="advanced">Продвинутый</option>
        </Select>

        <Select
          value={currentTopic}
          onChange={(e) => applyParams({ topic: e.target.value })}
          aria-label="Фильтр по теме"
        >
          <option value="">Все темы</option>
          {availableTopics.map((topic) => (
            <option key={topic} value={topic}>
              #{topic}
            </option>
          ))}
        </Select>
      </div>

      {hasFilters && (
        <div className="mt-3 flex items-center justify-between border-t border-line-subtle pt-3 text-xs text-zinc-400">
          <span>{isPending ? "Обновление списка..." : "Применены фильтры"}</span>
          <button
            onClick={clearAll}
            className="inline-flex items-center gap-1 text-zinc-300 hover:text-emerald-400"
          >
            <X className="h-3.5 w-3.5" />
            Сбросить фильтры
          </button>
        </div>
      )}
    </div>
  );
}
