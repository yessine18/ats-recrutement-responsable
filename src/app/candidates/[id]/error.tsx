"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";

export default function CandidateDossierError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-20 text-center max-w-lg mx-auto space-y-6">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[2px] bg-zen-danger-soft border border-zen-danger/30 text-zen-danger font-display text-[11px] font-extrabold uppercase tracking-wider">
        <AlertTriangle className="h-3.5 w-3.5 text-zen-danger" />
        <span>Erreur de reconstruction du dossier</span>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-zen-ink">
          Erreur lors du chargement du dossier candidat
        </h2>
        <p className="text-xs text-zen-muted font-sans bg-white p-4 rounded-[2px] border border-zen-line text-left break-all leading-relaxed">
          {error?.message || "Le dossier candidat est momentanément indisponible ou n'a pas pu être reconstruit."}
        </p>
      </div>

      <div className="flex items-center justify-center gap-3 pt-2">
        <Link
          href="/candidates"
          className="inline-flex items-center gap-2 rounded-[2px] border border-zen-line bg-white px-5 py-2.5 text-xs font-display font-extrabold uppercase tracking-wider text-zen-ink hover:bg-zen-paper transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Retour aux candidats</span>
        </Link>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-[2px] bg-zen-ink px-5 py-2.5 text-xs font-display font-extrabold uppercase tracking-wider text-white hover:bg-zen-ink-2 transition-colors border border-zen-ink shadow-sm group"
        >
          <RefreshCw className="h-3.5 w-3.5 text-zen-lime transition-transform group-hover:rotate-45" />
          <span>Réessayer</span>
        </button>
      </div>
    </div>
  );
}
