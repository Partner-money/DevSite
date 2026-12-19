"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Terminal,
  Menu,
  X,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  LogIn,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface SiteHeaderProps {
  user: { id: string; email?: string } | null;
  role: "student" | "admin" | null;
  displayName: string | null;
  configured: boolean;
}

const navLinks = [
  { href: "/lessons", label: "Уроки" },
  { href: "/courses", label: "Курсы" },
];

export function SiteHeader({ user, role, displayName, configured }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (!configured) return;
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line-subtle bg-surface-0/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-7">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-zinc-100"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Terminal className="h-4 w-4" />
            </span>
            <span>
              Shell<span className="text-emerald-400">Forge</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Основная навигация">
            {navLinks.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-surface-2 text-zinc-100 font-medium"
                      : "text-zinc-400 hover:bg-surface-2/60 hover:text-zinc-100"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {user && (
              <Link
                href="/dashboard"
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors flex items-center gap-1.5",
                  pathname.startsWith("/dashboard")
                    ? "bg-surface-2 text-zinc-100 font-medium"
                    : "text-zinc-400 hover:bg-surface-2/60 hover:text-zinc-100"
                )}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Кабинет
              </Link>
            )}
            {role === "admin" && (
              <Link
                href="/admin"
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors flex items-center gap-1.5",
                  pathname.startsWith("/admin")
                    ? "bg-emerald-500/15 text-emerald-300 font-medium"
                    : "text-emerald-400/90 hover:bg-emerald-500/10 hover:text-emerald-300"
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Админ
              </Link>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <span className="max-w-[160px] truncate text-xs font-mono text-zinc-400">
                {displayName || user.email}
              </span>
              <button
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line-subtle bg-surface-2 px-3 text-xs text-zinc-300 transition-colors hover:border-line-strong hover:text-zinc-100 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Выйти
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
            >
              <LogIn className="h-3.5 w-3.5" />
              Войти
            </Link>
          )}
        </div>

        <button
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line-subtle text-zinc-300 hover:bg-surface-2 md:hidden"
          aria-label="Открыть меню"
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-line-subtle bg-surface-1 px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-md px-3 py-2 text-sm text-zinc-200 hover:bg-surface-2"
              >
                {item.label}
              </Link>
            ))}
            {user && (
              <Link
                href="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="rounded-md px-3 py-2 text-sm text-zinc-200 hover:bg-surface-2"
              >
                Личный кабинет
              </Link>
            )}
            {role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="rounded-md px-3 py-2 text-sm text-emerald-300 hover:bg-emerald-500/10"
              >
                Админ-панель
              </Link>
            )}
            <div className="mt-2 border-t border-line-subtle pt-2">
              {user ? (
                <button
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-300 hover:bg-surface-2"
                >
                  <LogOut className="h-4 w-4" />
                  Выйти ({displayName || user.email})
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-md bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300"
                >
                  <LogIn className="h-4 w-4" />
                  Войти / Регистрация
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
