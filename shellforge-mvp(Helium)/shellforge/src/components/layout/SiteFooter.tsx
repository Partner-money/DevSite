import Link from "next/link";
import { ShieldAlert, Terminal } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line-subtle bg-surface-1/50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
              <Terminal className="h-4 w-4 text-emerald-400" />
              ShellForge — Learn by Doing
            </div>
            <p className="text-xs leading-relaxed text-zinc-500">
              Практическая платформа по Linux, Bash, Git, Docker и системному администрированию.
              Весь контент доступен бесплатно и без обязательной регистрации.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-zinc-400">
            <Link href="/lessons" className="hover:text-zinc-200">Каталог уроков</Link>
            <Link href="/courses" className="hover:text-zinc-200">Курсы</Link>
            <Link href="/dashboard" className="hover:text-zinc-200">Личный кабинет</Link>
          </div>
        </div>

        <div className="mt-6 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-200/80">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            Загруженные сценарии (<code>setup.sh</code>, <code>verify.sh</code>, <code>cleanup.sh</code>)
            никогда не выполняются на сервере платформы. Перед локальным запуском проверяйте код
            и SHA-256; рекомендуем использовать изолированную VM, Docker-контейнер или WSL2.
          </p>
        </div>
      </div>
    </footer>
  );
}
