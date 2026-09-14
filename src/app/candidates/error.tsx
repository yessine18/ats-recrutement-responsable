"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function CandidatesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-16 text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
        <AlertCircle className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <h2 className="text-base font-bold text-slate-900">
          Impossible de charger la liste des candidats
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          {error?.message || "Une erreur inattendue est survenue lors de la communication avec la base de données."}
        </p>
      </div>
      <div className="pt-2">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Réessayer</span>
        </button>
      </div>
    </div>
  );
}
