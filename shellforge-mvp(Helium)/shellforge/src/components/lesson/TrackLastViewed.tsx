"use client";

import { useEffect } from "react";

export function TrackLastViewed({
  lessonId,
  enabled,
}: {
  lessonId: string;
  enabled: boolean;
}) {
  useEffect(() => {
    if (!enabled) return;
    fetch("/api/progress/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lesson_id: lessonId }),
    }).catch(() => {
      // не прерываем чтение урока при временной ошибке трекинга
    });
  }, [lessonId, enabled]);

  return null;
}
