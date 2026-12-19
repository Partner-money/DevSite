"use client";

import { useState } from "react";
import { Download, FileArchive, FileCode2, FileText, Copy, Check } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ATTACHMENT_ROLE_META, cn, formatBytes } from "@/lib/utils";
import type { LessonAttachment } from "@/types/database";

export function AttachmentsList({ attachments }: { attachments: LessonAttachment[] }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (attachments.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line-strong bg-surface-1 p-5 text-sm text-zinc-500">
        Практические файлы к этому уроку пока не загружены.
      </div>
    );
  }

  async function copyHash(id: string, hash: string) {
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  }

  return (
    <div className="divide-y divide-line-subtle overflow-hidden rounded-xl border border-line-subtle bg-surface-1">
      {attachments.map((file) => {
        const meta = ATTACHMENT_ROLE_META[file.file_role] ?? ATTACHMENT_ROLE_META.resource;
        const Icon =
          file.file_role === "archive"
            ? FileArchive
            : file.file_role === "readme"
              ? FileText
              : FileCode2;

        return (
          <div
            key={file.id}
            className="flex flex-col gap-3 p-4 transition-colors hover:bg-surface-2/40 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line-subtle bg-surface-2 text-zinc-300">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-mono text-sm font-medium text-zinc-100">
                    {file.filename}
                  </span>
                  <Badge className={cn("font-mono text-[10px]", meta.className)}>
                    {meta.label}
                  </Badge>
                  <span className="text-xs text-zinc-500">{formatBytes(file.file_size)}</span>
                </div>
                {file.description && (
                  <p className="mt-1 text-xs text-zinc-400">{file.description}</p>
                )}
                {file.sha256_hash && (
                  <button
                    type="button"
                    onClick={() => copyHash(file.id, file.sha256_hash!)}
                    className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 hover:text-zinc-300"
                    title="Скопировать полную контрольную сумму SHA-256"
                  >
                    {copiedId === file.id ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    sha256: {file.sha256_hash.slice(0, 16)}…
                  </button>
                )}
              </div>
            </div>

            <a
              href={`/api/attachments/${file.id}/download`}
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
            >
              <Download className="h-3.5 w-3.5" />
              Скачать
            </a>
          </div>
        );
      })}
    </div>
  );
}
