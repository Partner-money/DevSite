import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AttachmentRole, Difficulty } from "@/types/database";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 Б";
  if (bytes < 1024) return `${bytes} Б`;
  const units = ["КБ", "МБ", "ГБ"];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

export function formatDateRu(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

export function slugify(input: string): string {
  const cyrillicMap: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh",
    з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
    п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts",
    ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  return input
    .toLowerCase()
    .split("")
    .map((ch) => (ch in cyrillicMap ? cyrillicMap[ch] : ch))
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const DIFFICULTY_META: Record<Difficulty, { label: string; className: string }> = {
  beginner: {
    label: "Начальный",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  intermediate: {
    label: "Средний",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  advanced: {
    label: "Продвинутый",
    className: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  },
};

export const ATTACHMENT_ROLE_META: Record<AttachmentRole, { label: string; className: string }> = {
  setup: {
    label: "setup.sh",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  verify: {
    label: "verify.sh",
    className: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  },
  cleanup: {
    label: "cleanup.sh",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  readme: {
    label: "README",
    className: "border-zinc-500/30 bg-zinc-500/10 text-zinc-200",
  },
  archive: {
    label: "Архив",
    className: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  },
  resource: {
    label: "Материал",
    className: "border-zinc-600/40 bg-zinc-800/60 text-zinc-300",
  },
};

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anonKey &&
      !url.includes("your-project-ref") &&
      anonKey !== "your-anon-key"
  );
}

export function sanitizeHref(href: string | undefined): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (trimmed.startsWith("#")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (["http:", "https:", "mailto:"].includes(parsed.protocol)) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
