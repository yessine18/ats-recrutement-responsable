import React from "react";
import Link from "next/link";
import { Compass, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="py-24 text-center max-w-lg mx-auto space-y-6">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[2px] bg-zen-paper border border-zen-line text-zen-ink font-display text-[11px] font-extrabold uppercase tracking-wider">
        <Compass className="h-3.5 w-3.5 text-zen-forest" />
        <span>404 · Ressource introuvable</span>
      </div>

      <div className="space-y-2">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-zen-ink">
          Page ou ressource introuvable
        </h1>
        <p className="text-xs text-zen-muted font-sans max-w-md mx-auto leading-relaxed">
          L&apos;identifiant ou l&apos;URL demandé ne correspond à aucun dossier ou poste actif dans le système.
        </p>
      </div>

      <div className="pt-2">
        <Link
          href="/candidates"
          className="inline-flex items-center gap-2 rounded-[2px] bg-zen-ink px-6 py-3 text-xs font-display font-extrabold uppercase tracking-wider text-white hover:bg-zen-ink-2 transition-colors border border-zen-ink shadow-sm group"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-zen-lime transition-transform group-hover:-translate-x-0.5" />
          <span>Retour aux candidats</span>
        </Link>
      </div>
    </div>
  );
}
