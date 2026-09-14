import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  Users,
  Briefcase,
  FileCheck2,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { PipelineStatusBadge } from "@/components/ui/status-badge";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [totalCandidates, newCandidates, toReviewCandidates, recentCandidates] = await Promise.all([
    prisma.candidate.count(),
    prisma.candidate.count({ where: { pipelineStatus: "NEW" } }),
    prisma.candidate.count({ where: { pipelineStatus: "TO_REVIEW" } }),
    prisma.candidate.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { facts: true },
        },
      },
    }),
  ]);

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      {/* Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Tableau de bord Recrutement
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pilotage responsable des candidatures • Moteur d&apos;extraction factuelle Gemini 3.5 Flash Lite
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/candidates"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            <span>Ingestion de CV</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Candidatures
            </span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900">{totalCandidates}</div>
          <p className="text-[11px] text-slate-500 mt-1">Dossiers archivés sous conformité RGPD</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Nouvelles (Étape NEW)
            </span>
            <Clock className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-blue-700">{newCandidates}</div>
          <p className="text-[11px] text-slate-500 mt-1">En attente d&apos;analyse initiale du recruteur</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              À Évaluer (TO_REVIEW)
            </span>
            <FileCheck2 className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-amber-700">{toReviewCandidates}</div>
          <p className="text-[11px] text-slate-500 mt-1">Dossiers en cours d&apos;examen approfondi</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Gouvernance Éthique
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2.5 text-base font-bold text-emerald-800">100% Humain</div>
          <p className="text-[11px] text-slate-500 mt-1">Zéro rejet ou score automatisé</p>
        </div>
      </div>

      {/* Recruiter Workspace & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Ingested Candidates */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-slate-700" />
              <h2 className="text-sm font-semibold text-slate-900">
                Dernières Candidatures Reçues
              </h2>
            </div>
            <Link
              href="/candidates"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:underline"
            >
              <span>Voir tout</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {recentCandidates.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <p className="text-xs">Aucune candidature enregistrée pour le moment.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentCandidates.map((c) => (
                <div
                  key={c.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white font-bold text-xs shrink-0 shadow-2xs">
                      {c.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <Link
                        href={`/candidates/${c.id}`}
                        className="font-semibold text-xs text-slate-900 hover:underline"
                      >
                        {c.fullName}
                      </Link>
                      <div className="text-[11px] text-slate-500">{c.email}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-4">
                    <PipelineStatusBadge status={c.pipelineStatus} size="sm" />
                    <span className="text-[11px] text-slate-500 font-medium">
                      {c._count.facts} faits
                    </span>
                    <Link
                      href={`/candidates/${c.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:underline"
                    >
                      <span>Dossier</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Responsible AI Principles Card */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Charte Éthique & IA
            </h3>
          </div>

          <div className="space-y-3 text-xs text-slate-600">
            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
              <span className="font-semibold text-slate-900 block">
                1. Moteur Factual-First
              </span>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                L&apos;IA est un assistant d&apos;extraction, pas un recruteur. Elle relève des faits verbatim sans inférence.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
              <span className="font-semibold text-slate-900 block">
                2. Zéro Score Algorithmique
              </span>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Aucun pourcentage de matching ni note globale pour éviter les biais statistiques d&apos;exclusion.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
              <span className="font-semibold text-slate-900 block">
                3. Responsabilité Humaine
              </span>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Le rejet ou l&apos;avancement d&apos;un candidat nécessite obligatoirement une validation humaine explicite.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
