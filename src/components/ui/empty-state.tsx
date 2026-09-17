import React from "react";
import Link from "next/link";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  resetLabel?: string;
  onReset?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  resetLabel,
  onReset,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-[2px] border border-zen-line bg-white p-12 text-center space-y-4 shadow-xs ${className}`}
    >
      {Icon && (
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[2px] bg-zen-paper text-zen-muted border border-zen-line">
          <Icon className="h-6 w-6 text-zen-muted" />
        </div>
      )}

      <div className="space-y-1.5 max-w-md mx-auto">
        <h3 className="font-display text-base font-bold text-zen-ink uppercase tracking-wider">
          {title}
        </h3>
        <p className="font-sans text-xs text-zen-muted leading-relaxed">
          {description}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {actionHref && actionLabel && (
          <Link
            href={actionHref}
            className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-lime-hover transition-colors"
          >
            <span>{actionLabel}</span>
          </Link>
        )}

        {onAction && actionLabel && !actionHref && (
          <button
            type="button"
            onClick={onAction}
            className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-lime-hover transition-colors"
          >
            <span>{actionLabel}</span>
          </button>
        )}

        {onReset && resetLabel && (
          <button
            type="button"
            onClick={onReset}
            className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] bg-zen-paper border border-zen-line text-xs font-display font-bold uppercase tracking-wider text-zen-ink hover:bg-zen-callout transition-colors"
          >
            <span>{resetLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
