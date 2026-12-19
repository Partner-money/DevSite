"use client";

import Link from "next/link";
import { useState } from "react";
import { NotebookPen, Save, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";

export function LessonNotes({
  lessonId,
  isAuthenticated,
  initialContent,
}: {
  lessonId: string;
  isAuthenticated: boolean;
  initialContent: string;
}) {
  const [content, setContent] = useState(initialContent);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl border border-line-subtle bg-surface-1 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
          <NotebookPen className="h-4 w-4 text-emerald-400" />
          Личные заметки
        </div>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          <Link href="/login" className="text-emerald-400 hover:underline">
            Войдите в аккаунт
          </Link>
          , чтобы сохранять собственные шпаргалки, найденные флаги команд и выводы по практике.
          Заметки видны только вам.
        </p>
      </div>
    );
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/notes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lesson_id: lessonId, content }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Ошибка сохранения заметки.");
        return;
      }
      setSavedAt(new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-line-subtle bg-surface-1 p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
          <NotebookPen className="h-4 w-4 text-emerald-400" />
          Личные заметки
        </div>
        {savedAt && (
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
            <Check className="h-3 w-3" />
            Сохранено в {savedAt}
          </span>
        )}
      </div>

      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Запишите рабочие команды, наблюдения или вопросы по этому уроку..."
        rows={7}
        className="font-mono text-xs leading-relaxed"
        maxLength={20000}
      />

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-zinc-500">
          {content.length} / 20 000 · Приватно
        </span>
        <Button size="sm" variant="secondary" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Сохранить
        </Button>
      </div>

      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
