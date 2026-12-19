import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-line-subtle bg-surface-2 px-2 py-0.5 text-xs font-medium text-zinc-300",
        className
      )}
    >
      {children}
    </span>
  );
}
