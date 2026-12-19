"use client";

import Link from "next/link";
import { useState } from "react";
import { Bookmark, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { ProgressStatus } from "@/types/database";

interface LessonActionsProps {
  lessonId: string;
  isAuthenticated: boolean;
  initialProgress: ProgressStatus | null;
  initialFavorite: boolean;
}

export function LessonActions({
  lessonId,
  isAuthenticated,
  initialProgress,
  initialFavorite,
}: LessonActionsProps) {
  const [progress, setProgress] = useState<ProgressStatus | null>(initialProgress);
  const [favorite, setFavorite] = useState(initialFavorite);
  const [busyProgress, setBusyProgress] = useState(false);
  const [busyFav, setBusyFav] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line-subtle bg-surface-1 px-3.5 py-2.5 text-xs text-zinc-400">
        <span>Хотите сохранять прогресс, заметки и избранное между устройствами?</span>
        <Link href="/login" className="font-medium text-emerald-400 hover:underline">
          Войти в аккаунт
        </Link>
      </div>
    );
  }

  async function toggleCompleted() {
    setBusyProgress(true);
    setFeedback(null);
    const nextStatus: ProgressStatus = progress === "completed" ? "in_progress" : "completed";
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lesson_id: lessonId, status: nextStatus }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setFeedback(err.error ?? "Не удалось обновить прогресс.");
        return;
      }
      setProgress(nextStatus);
    } finally {
      setBusyProgress(false);
    }
  }

  async function toggleFavorite() {
    setBusyFav(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/favorites", {
        method: favorite ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lesson_id: lessonId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setFeedback(err.error ?? "Не удалось изменить избранное.");
        return;
      }
      setFavorite((prev) => !prev);
    } finally {
      setBusyFav(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={progress === "completed" ? "primary" : "secondary"}
          size="sm"
          onClick={toggleCompleted}
          disabled={busyProgress}
        >
          {busyProgress ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : progress === "completed" ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <Circle className="h-3.5 w-3.5" />
          )}
          {progress === "completed" ? "Урок пройден" : "Отметить как пройденный"}
        </Button>

        <Button
          variant={favorite ? "outline" : "ghost"}
          size="sm"
          onClick={toggleFavorite}
          disabled={busyFav}
          className={favorite ? "border-amber-500/40 bg-amber-500/10 text-amber-300" : ""}
        >
          <Bookmark className={`h-3.5 w-3.5 ${favorite ? "fill-amber-400" : ""}`} />
          {favorite ? "В избранном" : "В избранное"}
        </Button>
      </div>
      {feedback && <p className="text-xs text-rose-400">{feedback}</p>}
    </div>
  );
}
