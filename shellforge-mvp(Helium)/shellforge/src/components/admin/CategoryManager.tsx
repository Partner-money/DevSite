"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { slugify } from "@/lib/utils";
import type { Category } from "@/types/database";

export function CategoryManager({ initialCategories }: { initialCategories: Category[] }) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug || slugify(name),
          description: description || null,
          sort_order: Number(sortOrder) || 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Не удалось создать категорию.");
        return;
      }
      setCategories((prev) => [...prev, data.category as Category]);
      setName("");
      setSlug("");
      setDescription("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Удалить категорию? Если к ней привязаны уроки или курсы, БД запретит удаление.")) return;
    setError(null);
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Не удалось удалить категорию.");
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-xl border border-line-subtle bg-surface-1 p-5 md:grid-cols-[1fr_1fr_100px_auto]"
      >
        <Input
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slug) setSlug(slugify(e.target.value));
          }}
          placeholder="Название (например, Kubernetes)"
        />
        <Input
          required
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="kubernetes"
          className="font-mono text-xs"
        />
        <Input
          type="number"
          min={0}
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          placeholder="Порядок"
        />
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Добавить
        </Button>
        <div className="md:col-span-4">
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Краткое описание категории (необязательно)"
          />
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="divide-y divide-line-subtle overflow-hidden rounded-xl border border-line-subtle bg-surface-1">
        {categories.map((cat) => (
          <div key={cat.id} className="flex items-center justify-between gap-4 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-zinc-100">{cat.name}</span>
                <span className="font-mono text-xs text-zinc-500">{cat.slug}</span>
                <span className="text-xs text-zinc-600">#{cat.sort_order}</span>
              </div>
              {cat.description && (
                <p className="mt-1 text-xs text-zinc-400">{cat.description}</p>
              )}
            </div>
            <Button variant="danger" size="sm" onClick={() => handleDelete(cat.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
