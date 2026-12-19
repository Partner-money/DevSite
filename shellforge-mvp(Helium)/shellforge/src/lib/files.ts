import crypto from "node:crypto";
import type { AttachmentRole } from "@/types/database";

export const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024; // 25 MB

// Строгий whitelist расширений учебных материалов.
// Веб-скрипты и исполняемые бинарники (.html, .svg, .js, .php, .exe и др.) запрещены.
export const ALLOWED_EXTENSIONS = new Set([
  ".sh",
  ".bash",
  ".md",
  ".txt",
  ".zip",
  ".tar",
  ".gz",
  ".tgz",
  ".yml",
  ".yaml",
  ".json",
  ".conf",
  ".cfg",
  ".ini",
  ".log",
  ".patch",
  ".diff",
  ".example",
  ".dockerfile",
]);

const TEXT_EXTENSIONS = new Set([
  ".sh",
  ".bash",
  ".md",
  ".txt",
  ".yml",
  ".yaml",
  ".json",
  ".conf",
  ".cfg",
  ".ini",
  ".log",
  ".patch",
  ".diff",
  ".example",
  ".dockerfile",
]);

const DANGEROUS_EXTENSIONS = new Set([
  ".html", ".htm", ".xhtml", ".svg", ".js", ".mjs", ".cjs", ".ts", ".jsx", ".tsx",
  ".php", ".phtml", ".py", ".rb", ".pl", ".exe", ".dll", ".so", ".bat", ".cmd", ".ps1", ".msi",
]);

export function sanitizeFilename(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() ?? "file.txt";
  // Убираем управляющие символы, кавычки и небезопасные знаки
  const cleaned = base
    .replace(/[\x00-\x1F\x7F<>:"|?*]/g, "")
    .replace(/\.{2,}/g, ".")
    .trim();
  const limited = cleaned.slice(0, 120);
  if (!limited || limited === "." || limited === "..") {
    return "lab-file.txt";
  }
  return limited;
}

export function getExtension(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".tar.gz")) return ".gz";
  if (lower.endsWith(".env.example")) return ".example";
  const lastDot = lower.lastIndexOf(".");
  if (lastDot <= 0) return "";
  return lower.slice(lastDot);
}

export function inferAttachmentRole(filename: string): AttachmentRole {
  const lower = filename.toLowerCase();
  if (lower === "setup.sh" || lower.includes("setup")) return "setup";
  if (lower === "verify.sh" || lower.includes("verify") || lower.includes("check")) return "verify";
  if (lower === "cleanup.sh" || lower.includes("clean")) return "cleanup";
  if (lower.startsWith("readme")) return "readme";
  if (lower.endsWith(".zip") || lower.endsWith(".tar") || lower.endsWith(".gz") || lower.endsWith(".tgz")) {
    return "archive";
  }
  return "resource";
}

export function validateUploadedFile(
  originalName: string,
  buffer: Buffer
): { ok: true; filename: string; ext: string; sha256: string; mimeType: string } | { ok: false; error: string } {
  if (buffer.length === 0) {
    return { ok: false, error: "Файл пуст." };
  }
  if (buffer.length > MAX_ATTACHMENT_SIZE) {
    return { ok: false, error: "Размер файла превышает лимит 25 МБ." };
  }

  const filename = sanitizeFilename(originalName);
  const ext = getExtension(filename);

  if (DANGEROUS_EXTENSIONS.has(ext)) {
    return { ok: false, error: `Запрещённый тип файла: ${ext}` };
  }
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: `Неподдерживаемое расширение (${ext || "без расширения"}). Разрешены: ${Array.from(ALLOWED_EXTENSIONS).join(", ")}`,
    };
  }

  // Проверка сигнатур (magic bytes) для архивов и отсутствия нулевых байтов для текстовых файлов
  if (ext === ".zip") {
    const isZip =
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07);
    if (!isZip) {
      return { ok: false, error: "Содержимое файла не соответствует формату ZIP." };
    }
  } else if (ext === ".gz" || ext === ".tgz") {
    const isGz = buffer.length >= 2 && buffer[0] === 0x1f && buffer[1] === 0x8b;
    if (!isGz) {
      return { ok: false, error: "Содержимое файла не соответствует формату GZIP." };
    }
  } else if (TEXT_EXTENSIONS.has(ext)) {
    if (buffer.includes(0x00)) {
      return { ok: false, error: "Текстовый файл содержит недопустимые бинарные (NUL) байты." };
    }
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const mimeMap: Record<string, string> = {
    ".sh": "text/x-shellscript",
    ".bash": "text/x-shellscript",
    ".md": "text/markdown",
    ".txt": "text/plain",
    ".zip": "application/zip",
    ".gz": "application/gzip",
    ".tgz": "application/gzip",
    ".tar": "application/x-tar",
    ".yml": "application/yaml",
    ".yaml": "application/yaml",
    ".json": "application/json",
  };

  return {
    ok: true,
    filename,
    ext,
    sha256,
    mimeType: mimeMap[ext] ?? "text/plain",
  };
}

export function buildStoragePath(lessonId: string, ext: string): string {
  const safeExt = ext.replace(/[^a-z0-9.]/gi, "") || ".bin";
  return `lessons/${lessonId}/${crypto.randomUUID()}${safeExt}`;
}

export function buildContentDisposition(filename: string): string {
  const asciiFallback = filename.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}
