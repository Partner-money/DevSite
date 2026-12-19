"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Loader2, Terminal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next") ?? "/dashboard";
  const safeNext = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/dashboard";

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "auth_callback_failed"
      ? "Не удалось подтвердить сессию. Попробуйте войти снова."
      : null
  );
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "signin") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        router.push(safeNext);
        router.refresh();
      } else {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: { full_name: fullName.trim() || undefined },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session) {
          router.push(safeNext);
          router.refresh();
        } else {
          setInfo(
            "Аккаунт создан! Если в Supabase включено подтверждение email, перейдите по ссылке из письма."
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка соединения с Supabase.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6 py-8">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Terminal className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-100">
          {mode === "signin" ? "Вход в ShellForge" : "Создание аккаунта"}
        </h1>
        <p className="text-xs text-zinc-400">
          Просмотр уроков и скачивание практических файлов доступны без входа. Аккаунт нужен
          для прогресса, избранного и личных заметок.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-line-subtle bg-surface-1 p-6 space-y-5">
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-line-subtle bg-surface-0 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
              setInfo(null);
            }}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
              mode === "signin" ? "bg-surface-2 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
              setInfo(null);
            }}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
              mode === "signup" ? "bg-surface-2 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Регистрация
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Имя (необязательно)</label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Алексей"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Email</label>
            <Input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Пароль</label>
            <Input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 6 символов"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {info}
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "signin" ? "Войти" : "Зарегистрироваться"}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-zinc-500">Загрузка...</div>}>
      <LoginForm />
    </Suspense>
  );
}
