import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "secondary", size = "md", type = "button", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-emerald-500 text-zinc-950 font-medium hover:bg-emerald-400 border border-emerald-400/50 shadow-sm shadow-emerald-500/10",
      secondary:
        "bg-surface-2 text-zinc-100 hover:bg-surface-3 border border-line-subtle hover:border-line-strong",
      outline:
        "bg-transparent text-zinc-200 hover:bg-surface-2 border border-line-strong",
      ghost:
        "bg-transparent text-zinc-300 hover:text-zinc-100 hover:bg-surface-2 border border-transparent",
      danger:
        "bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 border border-rose-500/30",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-md gap-1.5",
      md: "h-9 px-4 text-sm rounded-lg gap-2",
      lg: "h-11 px-5 text-sm rounded-lg gap-2",
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
