import React from "react";
import {
  Clock,
  CheckCircle2,
  FileSearch,
  Users,
  AlertTriangle,
  AlertCircle,
  FileCheck2,
  HelpCircle,
} from "lucide-react";

export type PipelineStatusType = "NEW" | "TO_REVIEW" | "INTERVIEW" | "DECISION";
export type ParsingStatusType = "PENDING" | "SUCCESS" | "FAILED_EMPTY" | "FAILED_CORRUPT";

interface PipelineBadgeProps {
  status: string;
  size?: "sm" | "md";
}

export function PipelineStatusBadge({ status, size = "sm" }: PipelineBadgeProps) {
  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";

  switch (status) {
    case "NEW":
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-blue-50 text-blue-700 border border-blue-200/80 ${sizeClasses}`}
        >
          <Clock className="h-3 w-3 text-blue-600 shrink-0" />
          <span>Nouveau</span>
        </span>
      );
    case "TO_REVIEW":
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-amber-50 text-amber-800 border border-amber-200/80 ${sizeClasses}`}
        >
          <FileSearch className="h-3 w-3 text-amber-600 shrink-0" />
          <span>À analyser</span>
        </span>
      );
    case "INTERVIEW":
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-purple-50 text-purple-700 border border-purple-200/80 ${sizeClasses}`}
        >
          <Users className="h-3 w-3 text-purple-600 shrink-0" />
          <span>Entretien</span>
        </span>
      );
    case "DECISION":
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-slate-100 text-slate-800 border border-slate-300 ${sizeClasses}`}
        >
          <CheckCircle2 className="h-3 w-3 text-slate-600 shrink-0" />
          <span>Décision</span>
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-slate-100 text-slate-700 border border-slate-200 ${sizeClasses}`}
        >
          <HelpCircle className="h-3 w-3 text-slate-400 shrink-0" />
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
  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";

  switch (status) {
    case "SUCCESS":
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-md font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 ${sizeClasses}`}
        >
          <FileCheck2 className="h-3 w-3 text-emerald-600 shrink-0" />
          <span>Extrait</span>
        </span>
      );
    case "FAILED_EMPTY":
      return (
        <span
          title="Le fichier ne contient pas de texte lisible (scanné ou vide)"
          className={`inline-flex items-center gap-1 rounded-md font-medium bg-amber-50 text-amber-800 border border-amber-200/80 ${sizeClasses}`}
        >
          <AlertCircle className="h-3 w-3 text-amber-600 shrink-0" />
          <span>Non lisible</span>
        </span>
      );
    case "FAILED_CORRUPT":
      return (
        <span
          title="Fichier corrompu ou illisible"
          className={`inline-flex items-center gap-1 rounded-md font-medium bg-rose-50 text-rose-700 border border-rose-200/80 ${sizeClasses}`}
        >
          <AlertCircle className="h-3 w-3 text-rose-600 shrink-0" />
          <span>Corrompu</span>
        </span>
      );
    case "PENDING":
    default:
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-md font-medium bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses}`}
        >
          <Clock className="h-3 w-3 text-slate-400 shrink-0" />
          <span>En attente</span>
        </span>
      );
  }
}

export function DuplicateAlertBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  const sizeClasses = size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs";
  return (
    <span
      title="Un candidat avec cet email ou téléphone existe déjà dans la base"
      className={`inline-flex items-center gap-1 rounded font-medium bg-amber-100 text-amber-900 border border-amber-300 ${sizeClasses}`}
    >
      <AlertTriangle className="h-3 w-3 text-amber-700 shrink-0" />
      <span>Doublon potentiel</span>
    </span>
  );
}
