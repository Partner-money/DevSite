import { ShieldCheck, TerminalSquare } from "lucide-react";

export function LabSafetyBanner({ labDirectory }: { labDirectory?: string | null }) {
  return (
    <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
        <div className="space-y-1.5 text-sm">
          <p className="font-medium text-amber-200">
            Безопасный локальный запуск (файлы никогда не выполняются на сервере)
          </p>
          <p className="text-xs leading-relaxed text-amber-100/75">
            Рекомендуем запускать практические сценарии внутри виртуальной машины (VirtualBox / UTM),
            WSL2 или временного Docker-контейнера:
            <span className="mt-1.5 inline-flex items-center gap-1.5 rounded border border-amber-500/20 bg-surface-0/80 px-2.5 py-1 font-mono text-[11px] text-emerald-300">
              <TerminalSquare className="h-3.5 w-3.5" />
              docker run --rm -it -v &quot;$PWD&quot;:/lab ubuntu:24.04 bash
            </span>
          </p>
          {labDirectory && (
            <p className="text-xs text-amber-100/70">
              Изолированная рабочая директория:{" "}
              <code className="rounded bg-surface-0 px-1.5 py-0.5 font-mono text-zinc-200">
                {labDirectory}
              </code>{" "}
              (без <code>sudo</code>, с проверкой маркера при очистке).
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
