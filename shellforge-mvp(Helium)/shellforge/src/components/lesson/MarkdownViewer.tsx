import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/lesson/CodeBlock";
import { sanitizeHref } from "@/lib/utils";

/**
 * XSS-безопасный рендер Markdown:
 * - rehype-raw НЕ подключён (сырой HTML экранируется);
 * - ссылки фильтруются через sanitizeHref() (блокируются javascript: / data:).
 */
export function MarkdownViewer({ content }: { content: string }) {
  if (!content.trim()) {
    return (
      <p className="text-sm text-zinc-500">Конспект к этому уроку ещё не добавлен.</p>
    );
  }

  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre({ children }) {
            return <>{children}</>;
          },
          code({ className, children, ...props }) {
            const match = /language-([a-zA-Z0-9_-]+)/.exec(className || "");
            const text = String(children ?? "");
            const isBlock = Boolean(match) || text.includes("\n");
            if (isBlock) {
              return <CodeBlock code={text} language={match?.[1] ?? "text"} />;
            }
            return (
              <code
                className="rounded border border-line-subtle bg-surface-2 px-1.5 py-0.5 font-mono text-[0.875em] text-emerald-300"
                {...props}
              >
                {children}
              </code>
            );
          },
          a({ href, children }) {
            const safe = sanitizeHref(href);
            if (!safe) return <span>{children}</span>;
            const external = safe.startsWith("http://") || safe.startsWith("https://");
            return (
              <a
                href={safe}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer nofollow" : undefined}
                className="text-emerald-400 underline decoration-emerald-500/40 underline-offset-4 hover:text-emerald-300"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
