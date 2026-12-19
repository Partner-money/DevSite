"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-20 text-center">
      <span className="font-mono text-xs text-rose-400">RUNTIME_ERROR</span>
      <h2 className="mt-2 text-xl font-semibold text-zinc-100">Что-то пошло не так</h2>
      <p className="mt-2 text-sm text-zinc-400">
        {error.message || "Не удалось загрузить страницу."}
      </p>
      <Button variant="secondary" className="mt-6" onClick={() => reset()}>
        Попробовать снова
      </Button>
    </div>
  );
}
