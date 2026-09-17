import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PipelineStatusBadge, InterviewFormatBadge } from "@/components/ui/status-badge";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { DashboardQuickSearch } from "@/components/dashboard/dashboard-quick-search";
import { AlertTriangle, Clock, Calendar, ArrowRight, UserCheck, Briefcase } from "lucide-react";
import { formatSlaOverdue } from "@/lib/sla-utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const now = new Date();

  const [
    totalCandidates,
    newCandidates,
    toReviewCandidates,
    recentCandidates,
    jobCount,
    openJobCount,
    upcomingInterviewsCount,
    upcomingInterviews,
    overdueFeedbackInterviews,
  ] = await Promise.all([
    prisma.candidate.count(),
    prisma.candidate.count({ where: { pipelineStatus: "NEW" } }),
    prisma.candidate.count({ where: { pipelineStatus: "TO_REVIEW" } }),
    prisma.candidate.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        job: {
          select: { title: true, department: true },
        },
        _count: {
          select: { facts: true },
        },
      },
    }),
    prisma.job.count(),
    prisma.job.count({ where: { status: "OPEN" } }),
    prisma.interview.count({
      where: {
        status: "SCHEDULED",
        scheduledAt: { gte: now },
      },
    }),
    prisma.interview.findMany({
      where: {
        status: "SCHEDULED",
        scheduledAt: { gte: now },
      },
      take: 3,
      orderBy: { scheduledAt: "asc" },
      include: {
        candidate: {
          select: { fullName: true, email: true, job: { select: { title: true } } },
        },
      },
    }),
    prisma.interview.findMany({
      where: {
        status: "COMPLETED",
        feedbackDueAt: { lt: now },
      },
      take: 5,
      orderBy: { feedbackDueAt: "asc" },
      include: {
        candidate: {
          select: {
            fullName: true,
            job: { select: { title: true } },
            notes: { select: { createdAt: true } },
          },
        },
      },
    }),
  ]);

  // Exclude completed interviews where feedback was already submitted
  const actualOverdue = overdueFeedbackInterviews.filter((item) => {
    const cutoff = item.completedAt ?? item.scheduledAt;
    const hasNote = (item.candidate.notes || []).some((n) => n.createdAt >= cutoff);
    return !hasNote;
  });

  return (
    <div className="w-full flex flex-col animate-reveal">
      {/* ========================================================================= */}
      {/* 1. THE AUTHENTIC ZEN HOME HERO SECTION (.home-hero) - EDGE TO EDGE        */}
      {/* ========================================================================= */}
      <section className="w-full bg-zen-ink text-white py-14 sm:py-18 lg:py-20 border-b border-zen-ink-2 relative overflow-hidden">
        {/* Atmospheric glow */}
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-zen-lime/[0.04] rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center relative z-10">
          {/* Hero Copy (Left 8 cols) */}
          <div className="lg:col-span-8 space-y-7">
            <div className="flex items-center gap-3 text-xs text-[#c7cecb] uppercase tracking-[0.14em] font-sans">
              <span>Recrutement Éthique 2026</span>
              <span className="w-14 h-[2px] bg-zen-lime shrink-0" />
              <span>Fullstack AI / Supervision Humaine</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[68px] font-display font-extrabold tracking-[-0.035em] leading-[1.08] text-white">
              <span className="block">Construisez une équipe.</span>
              <em className="not-italic text-zen-lime block mt-1.5">Décidez en toute humanité.</em>
            </h1>

            <p className="max-w-2xl text-base sm:text-lg text-[#b8c1bd] font-sans leading-relaxed">
              Un ATS responsable fondé sur des preuves factuelles vérifiables. Zéro tri algorithmique,
              zéro notation opaque : chaque compétence est rigoureusement adossée à une citation verbatim du CV original.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                href="/candidates"
                className="btn-press inline-flex items-center gap-6 px-7 min-h-[50px] bg-zen-lime text-zen-ink font-display font-extrabold text-sm hover:bg-zen-lime-hover transition-colors rounded-[2px] shadow-sm group"
              >
                <span>Consulter les candidats ({totalCandidates})</span>
                <span className="text-base font-extrabold transition-transform group-hover:translate-x-1">→</span>
              </Link>
              <Link
                href="/jobs"
                className="btn-press inline-flex items-center gap-4 px-7 min-h-[50px] border border-white/30 text-white font-display font-bold text-sm hover:border-zen-lime hover:text-zen-lime transition-colors rounded-[2px]"
              >
                <span>Voir les offres d&apos;emploi ({jobCount})</span>
              </Link>
            </div>
          </div>

          {/* Hero Panel (Right 4 cols) */}
          <aside className="lg:col-span-4 border-l border-r border-white/15 px-8 py-7 flex flex-col justify-center space-y-5 bg-white/[0.02] backdrop-blur-xs">
            <div className="flex items-center justify-between pb-4 border-b border-white/15 text-[11px] uppercase tracking-[0.12em] text-[#b8c1bd] font-display font-bold">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-zen-lime shadow-[0_0_0_5px_rgba(183,213,45,0.18)] animate-pulse" />
                <span>Système Actif</span>
              </div>
              <span className="text-[#9da9a5]">ZEN / 2026</span>
            </div>

            {/* Metric 01: Candidates */}
            <div>
              <AnimatedCounter
                target={totalCandidates}
                formatPad={2}
                className="font-display text-[72px] sm:text-[84px] font-extrabold text-zen-lime leading-[0.86] tracking-[-0.08em]"
              />
              <p className="text-sm text-[#9da9a5] font-sans mt-2 max-w-[240px]">
                candidatures reçues avec faits extraits
              </p>
            </div>

            {/* Metric 02: Jobs */}
            <div className="pt-4 border-t border-white/15">
              <AnimatedCounter
                target={openJobCount}
                formatPad={2}
                className="font-display text-[60px] sm:text-[72px] font-extrabold text-white leading-[0.86] tracking-[-0.08em]"
              />
              <p className="text-sm text-[#9da9a5] font-sans mt-2 max-w-[240px]">
                postes ouverts au recrutement actif
              </p>
            </div>

            {/* Telemetry readout */}
            <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs text-[#9da9a5] font-sans">
              <span>Gouvernance IA</span>
              <strong className="text-zen-lime font-display font-bold">100% Humaine</strong>
            </div>
          </aside>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. SECTION ACTIONS REQUISES (WHAT NEEDS MY ATTENTION?)                    */}
      {/* ========================================================================= */}
      <section className="w-full bg-zen-paper pt-12 pb-6 border-b border-zen-line">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-12 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-1">
                Pilotage Opérationnel
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-zen-ink m-0">
                Ce qui requiert votre attention
              </h2>
            </div>

            <div className="flex items-center gap-3 text-xs font-sans text-zen-muted">
              <span>Mise à jour temps réel</span>
              <span className="h-1.5 w-1.5 rounded-full bg-zen-green" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Overdue Feedback Alert */}
            <div className={`p-6 rounded-[2px] border ${actualOverdue.length > 0 ? "bg-rose-50/70 border-rose-300" : "bg-white border-zen-line"} shadow-xs flex flex-col justify-between space-y-4`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[10px] uppercase tracking-wider font-bold text-zen-muted">
                    Retours d&apos;Évaluation
                  </span>
                  {actualOverdue.length > 0 ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-[2px] bg-rose-200 text-rose-800 font-bold">
                      <AlertTriangle className="h-3 w-3" />
                      {actualOverdue.length} en retard
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-[2px]">
                      À jour ✓
                    </span>
                  )}
                </div>

                <h3 className="font-display font-extrabold text-xl text-zen-ink m-0">
                  {actualOverdue.length > 0
                    ? `${actualOverdue.length} feedback(s) en dépassement SLA`
                    : "Aucun retard de feedback"}
                </h3>

                <p className="text-xs text-zen-muted font-sans leading-relaxed m-0">
                  {actualOverdue.length > 0
                    ? "Des entretiens terminés n'ont pas encore reçu l'évaluation requise de l'évaluateur."
                    : "Tous les entretiens terminés ont été évalués dans les délais impartis."}
                </p>

                {actualOverdue.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    {actualOverdue.slice(0, 2).map((item) => (
                      <div key={item.id} className="text-xs font-sans p-2 bg-white/80 rounded-[2px] border border-rose-200 flex items-center justify-between">
                        <span className="font-bold text-zen-ink truncate">{item.candidate.fullName}</span>
                        <span className="font-mono text-[10px] text-rose-700 font-bold shrink-0">
                          {item.feedbackDueAt ? formatSlaOverdue(item.feedbackDueAt, now) : "Retard"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/entretiens"
                className="btn-press inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-zen-ink hover:text-zen-green transition-colors"
              >
                <span>Accéder aux entretiens</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Card 2: Candidates Awaiting Review */}
            <div className="p-6 rounded-[2px] border border-zen-line bg-white shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[10px] uppercase tracking-wider font-bold text-zen-muted">
                    Revue des Candidatures
                  </span>
                  <span className="text-[10px] font-mono text-zen-green bg-zen-callout px-2 py-0.5 rounded-[2px] border border-zen-lime-dark font-bold">
                    {toReviewCandidates + newCandidates} en attente
                  </span>
                </div>

                <h3 className="font-display font-extrabold text-xl text-zen-ink m-0">
                  {toReviewCandidates} profil(s) à analyser
                </h3>

                <p className="text-xs text-zen-muted font-sans leading-relaxed m-0">
                  Candidatures avec faits textuels extraits nécessitant une qualification humaine avant passage en entretien.
                </p>

                <div className="pt-2 flex items-center gap-4 text-xs font-sans text-zen-ink">
                  <div>
                    <strong className="font-display font-extrabold text-lg text-zen-green">{newCandidates}</strong>
                    <span className="text-zen-muted block text-[11px]">Nouveaux</span>
                  </div>
                  <div className="border-l border-zen-line pl-4">
                    <strong className="font-display font-extrabold text-lg text-zen-ink">{toReviewCandidates}</strong>
                    <span className="text-zen-muted block text-[11px]">À analyser</span>
                  </div>
                </div>
              </div>

              <Link
                href="/candidates"
                className="btn-press inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-zen-ink hover:text-zen-green transition-colors"
              >
                <span>Examiner les candidatures</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Card 3: Upcoming Interviews */}
            <div className="p-6 rounded-[2px] border border-zen-line bg-white shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[10px] uppercase tracking-wider font-bold text-zen-muted">
                    Agenda Entretiens
                  </span>
                  <span className="text-[10px] font-mono text-zen-ink bg-zen-paper px-2 py-0.5 rounded-[2px] border border-zen-line font-bold">
                    {upcomingInterviewsCount} planifié{upcomingInterviewsCount > 1 ? "s" : ""}
                  </span>
                </div>

                <h3 className="font-display font-extrabold text-xl text-zen-ink m-0">
                  {upcomingInterviews.length > 0
                    ? `${upcomingInterviews.length} prochaine(s) session(s)`
                    : "Aucun entretien imminent"}
                </h3>

                <p className="text-xs text-zen-muted font-sans leading-relaxed m-0">
                  {upcomingInterviews.length > 0
                    ? "Entretiens techniques et screenings programmés dans l'agenda recruteur."
                    : "Planifiez des entretiens directement depuis le dossier d'un candidat."}
                </p>

                {upcomingInterviews.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    {upcomingInterviews.map((item) => (
                      <div key={item.id} className="text-xs font-sans p-2 bg-zen-paper rounded-[2px] border border-zen-line flex items-center justify-between">
                        <div className="truncate pr-2">
                          <span className="font-bold text-zen-ink block truncate">{item.candidate.fullName}</span>
                          <span className="text-[10px] text-zen-muted truncate block">{item.candidate.job?.title || "Poste"}</span>
                        </div>
                        <InterviewFormatBadge format={item.format} size="sm" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/entretiens"
                className="btn-press inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-zen-ink hover:text-zen-green transition-colors"
              >
                <span>Gérer le calendrier</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. SECTION 01: RECHERCHE RAPIDE MULTI-ENTITÉS                             */}
      {/* ========================================================================= */}
      <section className="w-full bg-zen-paper py-12 sm:py-16">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4 mb-8">
            <span className="font-display font-black text-zen-lime-dark text-lg pt-1">
              01
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] font-display font-extrabold text-zen-muted mb-2">
                Recherche Rapide
              </p>
              <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-zen-ink leading-tight">
                Retrouvez un dossier ou une offre.<br />
                Vérifiez chaque information instantanément.
              </h2>
            </div>
          </div>

          <div className="ml-0 md:ml-[60px]">
            <DashboardQuickSearch />
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. SECTION 02: DERNIÈRES CANDIDATURES REÇUES                              */}
      {/* ========================================================================= */}
      <section className="w-full bg-zen-paper pb-20">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4 mb-8">
            <span className="font-display font-black text-zen-lime-dark text-lg pt-1">
              02
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] font-display font-extrabold text-zen-muted mb-2">
                Dernières Candidatures
              </p>
              <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-zen-ink leading-tight">
                Profils qualifiés par l&apos;IA.<br />
                Prêts pour la décision humaine.
              </h2>
            </div>
          </div>

          {/* Connected Editorial Grid */}
          <div className="ml-0 md:ml-[60px] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-zen-line shadow-sm">
            {recentCandidates.map((c) => {
              const initials = c.fullName
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

              return (
                <Link
                  key={c.id}
                  href={`/candidates/${c.id}`}
                  className="card-lift group relative flex flex-col justify-between p-8 bg-white hover:bg-zen-ink-2 hover:text-white border-r border-b border-zen-line transition-all duration-200 min-h-[260px]"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-zen-muted group-hover:text-[#b8c1bd] font-display uppercase tracking-wider mb-4">
                      <span>{new Date(c.createdAt).toLocaleDateString("fr-FR")}</span>
                      <PipelineStatusBadge status={c.pipelineStatus} size="sm" />
                    </div>

                    <div className="flex items-center gap-3.5 mb-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-[2px] bg-zen-ink text-zen-lime font-display font-extrabold text-lg group-hover:bg-zen-lime group-hover:text-zen-ink shrink-0 transition-colors">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-extrabold text-xl text-zen-ink group-hover:text-white truncate m-0">
                          {c.fullName}
                        </h3>
                        <p className="text-xs text-zen-muted group-hover:text-[#b8c1bd] font-sans truncate m-0">
                          {c.job?.title ? `${c.job.title} · ` : ""}
                          {c.email}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zen-line group-hover:border-white/15 flex items-center justify-between text-xs">
                    <span className="text-zen-green group-hover:text-zen-lime font-display font-bold">
                      {c._count.facts} faits factuels prouvés
                    </span>
                    <span className="text-lg font-display text-zen-green group-hover:text-zen-lime transition-transform group-hover:translate-x-1.5">
                      →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="ml-0 md:ml-[60px] pt-6 flex justify-end">
            <Link
              href="/candidates"
              className="btn-press inline-flex items-center gap-2 font-display font-extrabold text-sm text-zen-green hover:text-zen-ink uppercase tracking-wider transition-colors group"
            >
              <span>Voir tous les candidats ({totalCandidates})</span>
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. SECTION 03: CADRE ÉTHIQUE & EXIGENCES                                  */}
      {/* ========================================================================= */}
      <section className="w-full bg-zen-ink text-white py-20 border-t border-white/6">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4 mb-12">
            <span className="font-display font-black text-zen-lime text-lg pt-1">
              03
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-[#98a7a1] mb-2">
                Cadre Commun
              </p>
              <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white leading-tight">
                Les principes d&apos;éthique RH.<br />
                Invariants et contrôlables.
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-white/15 shadow-sm">
            <article className="card-lift p-8 border-r border-b border-white/15 min-h-[220px] bg-white/[0.015] hover:bg-white/[0.05] transition-colors">
              <span className="font-display font-bold text-zen-lime text-xs">01</span>
              <h3 className="font-display font-extrabold text-lg text-white mt-4 mb-2">
                Factual-First
              </h3>
              <p className="text-xs text-[#aab6b1] font-sans leading-relaxed m-0">
                L&apos;IA est cantonnée à l&apos;extraction factuelle. Tout fait retenu doit être textuellement présent dans le document source.
              </p>
            </article>

            <article className="card-lift p-8 border-r border-b border-white/15 min-h-[220px] bg-white/[0.015] hover:bg-white/[0.05] transition-colors">
              <span className="font-display font-bold text-zen-lime text-xs">02</span>
              <h3 className="font-display font-extrabold text-lg text-white mt-4 mb-2">
                Zéro Score Opaque
              </h3>
              <p className="text-xs text-[#aab6b1] font-sans leading-relaxed m-0">
                Aucun score numérique global ni classement prédictif n&apos;est calculé afin de prévenir les discriminations algorithmiques.
              </p>
            </article>

            <article className="card-lift p-8 border-r border-b border-white/15 min-h-[220px] bg-white/[0.015] hover:bg-white/[0.05] transition-colors">
              <span className="font-display font-bold text-zen-lime text-xs">03</span>
              <h3 className="font-display font-extrabold text-lg text-white mt-4 mb-2">
                Gouvernance Humaine
              </h3>
              <p className="text-xs text-[#aab6b1] font-sans leading-relaxed m-0">
                Toute décision de passage en entretien ou de refus relève exclusivement de la responsabilité des recruteurs humains.
              </p>
            </article>

            <article className="card-lift p-8 border-r border-b border-white/15 min-h-[220px] bg-white/[0.015] hover:bg-white/[0.05] transition-colors">
              <span className="font-display font-bold text-zen-lime text-xs">04</span>
              <h3 className="font-display font-extrabold text-lg text-white mt-4 mb-2">
                Conformité RGPD
              </h3>
              <p className="text-xs text-[#aab6b1] font-sans leading-relaxed m-0">
                Rétention maximale de 24 mois (730 jours) avec purge automatique et respect strict des droits d&apos;accès et de rectification.
              </p>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
