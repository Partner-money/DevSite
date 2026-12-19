"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FolderKanban, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Уроки", icon: BookOpen, exact: true },
  { href: "/admin/courses", label: "Курсы", icon: Layers, exact: false },
  { href: "/admin/categories", label: "Категории", icon: FolderKanban, exact: false },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line-subtle pb-4">
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href || pathname.startsWith("/admin/lessons")
          : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm transition-colors",
              active
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-medium"
                : "border-line-subtle bg-surface-1 text-zinc-400 hover:bg-surface-2 hover:text-zinc-200"
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
