"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function CandidatesError({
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
        <span>Incident de télémétrie système</span>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-zen-ink">
          Impossible de charger le registre des candidats
        </h2>
        <p className="text-xs text-zen-muted font-sans bg-white p-4 rounded-[2px] border border-zen-line text-left break-all leading-relaxed">
          {error?.message || "Une erreur inattendue est survenue lors de la communication avec la base de données."}
        </p>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-[2px] bg-zen-ink px-5 py-2.5 text-xs font-display font-extrabold uppercase tracking-wider text-white hover:bg-zen-ink-2 transition-colors border border-zen-ink shadow-sm group"
        >
          <RefreshCw className="h-3.5 w-3.5 text-zen-lime transition-transform group-hover:rotate-45" />
          <span>Réinitialiser la télémétrie</span>
        </button>
      </div>
    </div>
  );
}
