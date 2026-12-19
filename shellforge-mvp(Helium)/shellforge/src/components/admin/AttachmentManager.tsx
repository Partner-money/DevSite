"use client";

import { useState } from "react";
import { Upload, Trash2, Loader2, FileCode2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { ATTACHMENT_ROLE_META, cn, formatBytes } from "@/lib/utils";
import type { AttachmentRole, LessonAttachment } from "@/types/database";

export function AttachmentManager({
  lessonId,
  initialAttachments,
}: {
  lessonId: string;
  initialAttachments: LessonAttachment[];
}) {
  const [attachments, setAttachments] = useState<LessonAttachment[]>(initialAttachments);
  const [file, setFile] = useState<File | null>(null);
  const [fileRole, setFileRole] = useState<AttachmentRole>("setup");
  const [description, setDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Выберите файл для загрузки.");
      return;
    }
    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      formData.append("lesson_id", lessonId);
      formData.append("file", file);
      formData.append("file_role", fileRole);
      formData.append("description", description.trim());

      const res = await fetch("/api/admin/attachments", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Не удалось загрузить файл.");
        return;
      }

      setAttachments((prev) => [...prev, data.attachment as LessonAttachment]);
      setFile(null);
      setDescription("");
      setSuccess(`Файл ${(data.attachment as LessonAttachment).filename} загружен (SHA-256 вычислен).`);
      const inputEl = document.getElementById("attachment-file-input") as HTMLInputElement | null;
      if (inputEl) inputEl.value = "";
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Удалить этот файл из урока и из Storage?")) return;
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/attachments/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Ошибка удаления файла.");
        return;
      }
      setAttachments((prev) => prev.filter((item) => item.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5 rounded-xl border border-line-subtle bg-surface-1 p-5">
      <div>
        <h2 className="text-base font-semibold text-zinc-100">Практические файлы и архивы</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Прикрепляйте <code>setup.sh</code>, <code>README.md</code>, <code>verify.sh</code>,{" "}
          <code>cleanup.sh</code>, <code>.zip</code>, конфиги и другие учебные материалы (до 25 МБ).
          Скрипты хранятся в приватном бакете и <strong>никогда не запускаются на сервере</strong>.
        </p>
      </div>

      <form onSubmit={handleUpload} className="space-y-3 rounded-lg border border-line-subtle bg-surface-2/40 p-4">
        <div className="grid gap-3 md:grid-cols-[1.5fr_0.8fr]">
          <div>
            <label className="mb-1 block text-xs text-zinc-400" htmlFor="attachment-file-input">
              Файл (.sh, .md, .zip, .tar.gz, .yml, .conf, .txt...)
            </label>
            <input
              id="attachment-file-input"
              type="file"
              accept=".sh,.bash,.md,.txt,.zip,.tar,.gz,.tgz,.yml,.yaml,.json,.conf,.cfg,.ini,.log,.patch,.diff,.dockerfile"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-zinc-300 file:mr-3 file:rounded-md file:border file:border-line-strong file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-zinc-200 hover:file:bg-surface-3"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Назначение файла</label>
            <Select
              value={fileRole}
              onChange={(e) => setFileRole(e.target.value as AttachmentRole)}
            >
              <option value="setup">setup.sh (создание среды)</option>
              <option value="readme">README.md (инструкция)</option>
              <option value="verify">verify.sh (самопроверка)</option>
              <option value="cleanup">cleanup.sh (очистка)</option>
              <option value="archive">Архив (.zip / .tar.gz)</option>
              <option value="resource">Доп. материал</option>
            </Select>
          </div>
        </div>

        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Короткое описание файла (необязательно)"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-300/80">
            <ShieldAlert className="h-3.5 w-3.5" />
            Проверяются расширение, размер и сигнатура файла.
          </span>
          <Button type="submit" variant="primary" size="sm" disabled={uploading || !file}>
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Загрузить файл
          </Button>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}
        {success && <p className="text-xs text-emerald-400">{success}</p>}
      </form>

      <div className="divide-y divide-line-subtle rounded-lg border border-line-subtle">
        {attachments.length === 0 ? (
          <p className="p-4 text-xs text-zinc-500">Файлы ещё не загружены.</p>
        ) : (
          attachments.map((att) => {
            const meta = ATTACHMENT_ROLE_META[att.file_role] ?? ATTACHMENT_ROLE_META.resource;
            return (
              <div key={att.id} className="flex items-center justify-between gap-3 p-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileCode2 className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-mono text-zinc-100">{att.filename}</span>
                      <Badge className={cn("text-[10px]", meta.className)}>{meta.label}</Badge>
                      <span className="text-zinc-500">{formatBytes(att.file_size)}</span>
                    </div>
                    {att.sha256_hash && (
                      <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                        sha256: {att.sha256_hash}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleDelete(att.id)}
                  disabled={deletingId === att.id}
                >
                  {deletingId === att.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
