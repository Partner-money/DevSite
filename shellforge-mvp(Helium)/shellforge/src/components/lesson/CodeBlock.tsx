"use client";

import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

/**
 * Безопасный компонент отображения блоков кода и терминальных команд.
 * НЕ использует dangerouslySetInnerHTML — все строки рендерятся как React text nodes.
 */
export function CodeBlock({
  code,
  language = "bash",
}: {
  code: string;
  language?: string;
}) {
  const [copied, setCopied] = useState(false);
  const cleanCode = code.replace(/\n$/, "");
  const lines = cleanCode.split("\n");
  const isShell = ["bash", "sh", "shell", "zsh", "console"].includes(language.toLowerCase());

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(cleanCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API может быть недоступен в небезопасном HTTP-контексте
    }
  }

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-line-subtle bg-[#0b0b0f]">
      <div className="flex items-center justify-between border-b border-line-subtle bg-surface-2/70 px-3.5 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-mono text-zinc-400">
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          {language || "text"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-400 transition-colors hover:bg-surface-3 hover:text-zinc-100"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              Скопировано
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Копировать
            </>
          )}
        </button>
      </div>

      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-zinc-200">
        <code>
          {lines.map((line, idx) => {
            const isComment = isShell && line.trimStart().startsWith("#");
            return (
              <div key={idx} className={isComment ? "text-zinc-500 italic" : "text-zinc-100"}>
                {line || " "}
              </div>
            );
          })}
        </code>
      </pre>
    </div>
  );
}
