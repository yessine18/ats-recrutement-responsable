import React from "react";
import { AlertTriangle } from "lucide-react";
import { formatSlaRemaining, formatSlaOverdue } from "@/lib/sla-utils";

export type PipelineStatusType = "NEW" | "TO_REVIEW" | "INTERVIEW" | "DECISION";
export type ParsingStatusType = "PENDING" | "SUCCESS" | "FAILED_EMPTY" | "FAILED_CORRUPT";

interface PipelineBadgeProps {
  status: string;
  size?: "sm" | "md";
}

export function PipelineStatusBadge({ status, size = "sm" }: PipelineBadgeProps) {
  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-1 text-xs";

  switch (status) {
    case "NEW":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-zen-line bg-white text-zen-ink ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-green shrink-0" />
          <span>Nouveau</span>
        </span>
      );
    case "TO_REVIEW":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-zen-lime-dark bg-zen-callout text-zen-ink ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-lime-dark shrink-0" />
          <span>À analyser</span>
        </span>
      );
    case "INTERVIEW":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-white/20 bg-zen-ink text-zen-lime ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-lime shrink-0" />
          <span>Entretien</span>
        </span>
      );
    case "DECISION":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-zen-lime bg-zen-ink-2 text-white ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-lime shrink-0" />
          <span>Décision</span>
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-medium uppercase tracking-wider rounded-[2px] border border-zen-line bg-white text-zen-muted ${sizeClasses}`}
        >
          <span>{status}</span>
        </span>
      );
  }
}

interface ParsingBadgeProps {
  status: string;
  size?: "sm" | "md";
}

export function ParsingStatusBadge({ status, size = "sm" }: ParsingBadgeProps) {
  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-1 text-xs";

  switch (status) {
    case "SUCCESS":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-zen-lime-dark bg-zen-callout text-zen-green ${sizeClasses}`}
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-zen-green" />
          <span>Extrait ✓</span>
        </span>
      );
    case "FAILED_EMPTY":
      return (
        <span
          title="Document sans texte exploitable (image scannée ou vide)"
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-[#d9553f] bg-zen-danger-soft text-zen-danger ${sizeClasses}`}
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-zen-danger" />
          <span>Non lisible</span>
        </span>
      );
    case "FAILED_CORRUPT":
      return (
        <span
          title="Fichier corrompu ou illisible"
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-[#d9553f] bg-zen-danger-soft text-zen-danger ${sizeClasses}`}
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-zen-danger" />
          <span>Corrompu</span>
        </span>
      );
    case "PENDING":
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-medium uppercase tracking-wider rounded-[2px] border border-zen-line bg-white text-zen-muted ${sizeClasses}`}
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-zen-muted" />
          <span>En attente</span>
        </span>
      );
  }
}

export function DuplicateAlertBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs";
  return (
    <span
      title="Candidat avec email ou téléphone existant identifié dans la base"
      className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-[#d9553f] bg-zen-danger-soft text-zen-danger ${sizeClasses}`}
    >
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-zen-danger" />
      <span>Doublon potentiel</span>
    </span>
  );
}

interface InterviewStatusBadgeProps {
  status: string;
  size?: "sm" | "md";
}

export function InterviewStatusBadge({ status, size = "sm" }: InterviewStatusBadgeProps) {
  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-1 text-xs";

  switch (status) {
    case "SCHEDULED":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-white/20 bg-zen-ink text-zen-lime ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-lime animate-pulse shrink-0" />
          <span>Planifié</span>
        </span>
      );
    case "COMPLETED":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-zen-lime-dark bg-zen-callout text-zen-green ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-green shrink-0" />
          <span>Terminé ✓</span>
        </span>
      );
    case "CANCELLED":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-medium uppercase tracking-wider rounded-[2px] border border-zen-line bg-white text-zen-muted ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-muted shrink-0" />
          <span>Annulé</span>
        </span>
      );
    case "DECLINED":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-[#d9553f] bg-zen-danger-soft text-zen-danger ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-danger shrink-0" />
          <span>Décliné</span>
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-medium uppercase tracking-wider rounded-[2px] border border-zen-line bg-white text-zen-muted ${sizeClasses}`}
        >
          <span>{status}</span>
        </span>
      );
  }
}

interface InterviewFormatBadgeProps {
  format: string;
  size?: "sm" | "md";
}

export function InterviewFormatBadge({ format, size = "sm" }: InterviewFormatBadgeProps) {
  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-1 text-xs";

  switch (format) {
    case "SCREENING":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-semibold uppercase tracking-wider rounded-[2px] border border-zen-line bg-white text-zen-ink ${sizeClasses}`}
        >
          <span>Préqualification</span>
        </span>
      );
    case "TECHNICAL":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-zen-lime-dark bg-zen-callout text-zen-ink ${sizeClasses}`}
        >
          <span>Technique</span>
        </span>
      );
    case "FINAL":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-white/20 bg-zen-ink text-white ${sizeClasses}`}
        >
          <span className="text-zen-lime text-[11px] font-black">★</span>
          <span>Entretien Final</span>
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-medium uppercase tracking-wider rounded-[2px] border border-zen-line bg-white text-zen-muted ${sizeClasses}`}
        >
          <span>{format}</span>
        </span>
      );
  }
}

interface JobStatusBadgeProps {
  status: string;
  size?: "sm" | "md";
}

export function JobStatusBadge({ status, size = "sm" }: JobStatusBadgeProps) {
  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-1 text-xs";

  switch (status) {
    case "OPEN":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-zen-lime-dark bg-zen-callout text-zen-green ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-green shrink-0" />
          <span>Poste ouvert</span>
        </span>
      );
    case "DRAFT":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-amber-300 bg-amber-50 text-amber-800 ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
          <span>Brouillon</span>
        </span>
      );
    case "CLOSED":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-medium uppercase tracking-wider rounded-[2px] border border-zen-line bg-zen-paper text-zen-muted ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-muted shrink-0" />
          <span>Clôturé</span>
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-medium uppercase tracking-wider rounded-[2px] border border-zen-line bg-white text-zen-muted ${sizeClasses}`}
        >
          <span>{status}</span>
        </span>
      );
  }
}

interface FeedbackStatusBadgeProps {
  state: "SUBMITTED" | "PENDING" | "OVERDUE" | string;
  durationText?: string | null;
  size?: "sm" | "md";
}

export function FeedbackStatusBadge({ state, durationText, size = "sm" }: FeedbackStatusBadgeProps) {
  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-1 text-xs";

  switch (state) {
    case "SUBMITTED":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-emerald-300 bg-emerald-50 text-emerald-800 ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
          <span>Feedback validé ✓</span>
        </span>
      );
    case "OVERDUE":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-rose-300 bg-rose-50 text-rose-800 ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-rose-600 shrink-0" />
          <span>SLA Dépassé ⚠{durationText ? ` · ${durationText}` : ""}</span>
        </span>
      );
    case "PENDING":
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-display font-semibold uppercase tracking-wider rounded-[2px] border border-amber-300 bg-amber-50 text-amber-900 ${sizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
          <span>Feedback en attente{durationText ? ` · ${durationText}` : ""}</span>
        </span>
      );
  }
}

export interface InterviewUnifiedStatusProps {
  status: string;
  feedbackState?: "SUBMITTED" | "PENDING" | "OVERDUE" | string | null;
  feedbackDueAt?: string | Date | null;
  size?: "sm" | "md";
  showSubtext?: boolean;
}

/**
 * Unified, unambiguous single-badge presentation for interview state & evaluation SLA.
 * Avoids double-badge clutter, eliminates horizontal overflow, and clarifies current operational state.
 */
export function InterviewUnifiedStatus({
  status,
  feedbackState,
  feedbackDueAt,
  size = "sm",
  showSubtext = true,
}: InterviewUnifiedStatusProps) {
  const badgeSizeClasses =
    size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs";

  // 1. SCHEDULED
  if (status === "SCHEDULED") {
    return (
      <div className="flex flex-col gap-0.5 items-start">
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-zen-lime-dark bg-zen-callout text-zen-ink ${badgeSizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-lime-dark animate-pulse shrink-0" />
          <span>Planifié</span>
        </span>
        {showSubtext && (
          <span className="text-[11px] text-zen-muted font-sans pl-0.5">
            Session à venir
          </span>
        )}
      </div>
    );
  }

  // 2. CANCELLED
  if (status === "CANCELLED") {
    return (
      <div className="flex flex-col gap-0.5 items-start">
        <span
          className={`inline-flex items-center gap-1.5 font-display font-medium uppercase tracking-wider rounded-[2px] border border-zen-line bg-zen-paper text-zen-muted ${badgeSizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-muted shrink-0" />
          <span>Annulé</span>
        </span>
        {showSubtext && (
          <span className="text-[11px] text-zen-muted font-sans pl-0.5">
            Session annulée
          </span>
        )}
      </div>
    );
  }

  // 3. DECLINED
  if (status === "DECLINED") {
    return (
      <div className="flex flex-col gap-0.5 items-start">
        <span
          className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-[#d9553f] bg-zen-danger-soft text-zen-danger ${badgeSizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zen-danger shrink-0" />
          <span>Décliné</span>
        </span>
        {showSubtext && (
          <span className="text-[11px] text-zen-muted font-sans pl-0.5">
            Par le candidat
          </span>
        )}
      </div>
    );
  }

  // 4. COMPLETED (Differentiate evaluation / feedback lifecycle)
  if (status === "COMPLETED") {
    if (feedbackState === "SUBMITTED") {
      return (
        <div className="flex flex-col gap-0.5 items-start">
          <span
            className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-emerald-300 bg-emerald-50 text-emerald-800 ${badgeSizeClasses}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
            <span>Feedback validé ✓</span>
          </span>
          {showSubtext && (
            <span className="text-[11px] text-emerald-700 font-sans pl-0.5">
              Entretien terminé
            </span>
          )}
        </div>
      );
    }

    if (feedbackState === "OVERDUE") {
      const delayText = feedbackDueAt ? formatSlaOverdue(feedbackDueAt) : "Délai expiré";
      return (
        <div className="flex flex-col gap-0.5 items-start">
          <span
            className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider rounded-[2px] border border-rose-300 bg-rose-50 text-rose-800 ${badgeSizeClasses}`}
          >
            <AlertTriangle className="h-3 w-3 text-rose-600 shrink-0" />
            <span>SLA Dépassé</span>
          </span>
          {showSubtext && (
            <span className="text-[11px] text-rose-700 font-bold font-sans pl-0.5">
              {delayText}
            </span>
          )}
        </div>
      );
    }

    // Default for completed: PENDING feedback
    const remainingText = feedbackDueAt ? formatSlaRemaining(feedbackDueAt) : "Évaluation requise";
    return (
      <div className="flex flex-col gap-0.5 items-start">
        <span
          className={`inline-flex items-center gap-1.5 font-display font-semibold uppercase tracking-wider rounded-[2px] border border-amber-300 bg-amber-50 text-amber-900 ${badgeSizeClasses}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
          <span>Attente feedback</span>
        </span>
        {showSubtext && (
          <span className="text-[11px] text-amber-800 font-sans pl-0.5">
            ⏳ {remainingText}
          </span>
        )}
      </div>
    );
  }

  // Fallback
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-display font-medium uppercase tracking-wider rounded-[2px] border border-zen-line bg-white text-zen-muted ${badgeSizeClasses}`}
    >
      <span>{status}</span>
    </span>
  );
}


