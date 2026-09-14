import Link from "next/link";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Tableau de bord Recrutement</h1>
          <p className="text-sm text-slate-600 mt-1">
            Pilotage responsable des candidatures Fullstack & Automatisation IA.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            href="/jobs"
            className="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800 transition-colors"
          >
            Consulter les offres
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">Postes Ouverts</div>
          <div className="mt-2 text-3xl font-bold text-slate-900">1</div>
          <div className="mt-1 text-xs text-slate-500">Lead Fullstack & AI Engineer</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">Nouvelles Candidatures</div>
          <div className="mt-2 text-3xl font-bold text-slate-900">0</div>
          <div className="mt-1 text-xs text-slate-500">Étape NEW (à trier)</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">En Cours d&apos;Évaluation</div>
          <div className="mt-2 text-3xl font-bold text-slate-900">0</div>
          <div className="mt-1 text-xs text-slate-500">Étape TO_REVIEW</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">Alertes SLA Dépassé</div>
          <div className="mt-2 text-3xl font-bold text-emerald-700">0</div>
          <div className="mt-1 text-xs text-slate-500">Toutes candidatures traitées &lt; 5j</div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">État du Système & Architecture</h2>
        <div className="mt-3 text-sm text-slate-600 space-y-2">
          <p>
            • <strong>Phase active</strong> : PHASE 2 — ARCHITECTURE + SQUELETTE DU PROJET validé.
          </p>
          <p>
            • <strong>Gouvernance éthique</strong> : Zéro score global algorithmique • Zéro rejet automatique • Validation humaine obligatoire avant communication.
          </p>
          <p>
            • <strong>Prochaine étape</strong> : Vertical Slice 1 (Ingestion de candidatures & Extraction factuelle).
          </p>
        </div>
      </div>
    </div>
  );
}
