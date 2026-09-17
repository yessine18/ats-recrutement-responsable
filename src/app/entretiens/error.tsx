"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";

export default function EntretiensError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Entretiens Route Error]:", error);
  }, [error]);

  return (
    <div className="rounded-[2px] border border-[#d9553f] bg-zen-danger-soft p-8 sm:p-12 text-center space-y-6 max-w-2xl mx-auto my-12 shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[2px] bg-[#d9553f] text-white">
        <AlertTriangle className="h-6 w-6" />
      </div>

      <div className="space-y-2">
        <span className="font-display text-xs font-black uppercase tracking-widest text-zen-danger">
          ERREUR SYSTÈME · MODULE ENTRETIENS
        </span>
        <h2 className="font-display text-xl sm:text-2xl font-black text-zen-ink">
          Impossible de charger les entretiens
        </h2>
        <p className="font-sans text-xs text-zen-muted max-w-md mx-auto leading-relaxed">
          Une anomalie s&apos;est produite lors de la communication avec la base de données ou le service d&apos;automatisation.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => reset()}
          className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-[2px] bg-zen-ink text-white font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-ink-2 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Réessayer</span>
        </button>

        <Link
          href="/dashboard"
          className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-[2px] bg-white border border-zen-line text-zen-ink font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-paper transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Retour au tableau de bord</span>
        </Link>
      </div>
    </div>
  );
}
