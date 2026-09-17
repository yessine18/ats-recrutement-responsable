"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Video,
  MapPin,
  Search,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import { InterviewListItem, InterviewCounts } from "@/types/interview";
import {
  InterviewStatusBadge,
  InterviewFormatBadge,
  FeedbackStatusBadge,
  InterviewUnifiedStatus,
} from "@/components/ui/status-badge";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { InterviewStatus, InterviewFormat, WorkflowStatus } from "@prisma/client";
import { formatSlaRemaining, formatSlaOverdue } from "@/lib/sla-utils";
import { EmptyState } from "@/components/ui/empty-state";

interface InterviewListViewProps {
  initialInterviews: InterviewListItem[];
  initialCounts: InterviewCounts;
}

export function InterviewListView({
  initialInterviews,
  initialCounts,
}: InterviewListViewProps) {
  const [interviews] = useState<InterviewListItem[]>(initialInterviews);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [formatFilter, setFormatFilter] = useState<string>("ALL");

  const feedbackOverdueCount = useMemo(() => {
    return interviews.filter(
      (i) => i.status === InterviewStatus.COMPLETED && i.feedbackState === "OVERDUE"
    ).length;
  }, [interviews]);

  const feedbackRequiredCount = useMemo(() => {
    return interviews.filter(
      (i) =>
        i.status === InterviewStatus.COMPLETED &&
        (i.feedbackState === "PENDING" || i.feedbackState === "OVERDUE")
    ).length;
  }, [interviews]);

  // Client-side filtering for instantaneous reactivity
  const filteredInterviews = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999
    );

    return interviews.filter((item) => {
      const scheduledDate = new Date(item.scheduledAt);

      // Search Query
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q.length === 0 ||
        item.candidateName.toLowerCase().includes(q) ||
        item.candidateEmail.toLowerCase().includes(q) ||
        item.jobTitle.toLowerCase().includes(q) ||
        (item.location && item.location.toLowerCase().includes(q));

      // Status Filter
      let matchesStatus = true;
      if (statusFilter === "UPCOMING") {
        matchesStatus =
          item.status === InterviewStatus.SCHEDULED && scheduledDate >= now;
      } else if (statusFilter === "TODAY") {
        matchesStatus =
          scheduledDate >= startOfToday && scheduledDate <= endOfToday;
      } else if (statusFilter === "FEEDBACK_REQUIRED") {
        matchesStatus =
          item.status === InterviewStatus.COMPLETED &&
          (item.feedbackState === "PENDING" || item.feedbackState === "OVERDUE");
      } else if (statusFilter === "COMPLETED") {
        matchesStatus = item.status === InterviewStatus.COMPLETED;
      } else if (statusFilter === "CANCELLED") {
        matchesStatus =
          item.status === InterviewStatus.CANCELLED ||
          item.status === InterviewStatus.DECLINED;
      }

      // Format Filter
      const matchesFormat =
        formatFilter === "ALL" || item.format === formatFilter;

      return matchesSearch && matchesStatus && matchesFormat;
    });
  }, [interviews, searchQuery, statusFilter, formatFilter]);

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setFormatFilter("ALL");
  };

  const getMonogram = (name: string) => {
    if (!name) return "EN";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const formatDateTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch {
      return isoString;
    }
  };

  return (
    <div className="w-full max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 py-10 lg:py-14 space-y-8 animate-reveal">
      {/* Section Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-zen-line">
        <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4">
          <span className="font-display font-extrabold text-zen-lime-dark text-base pt-1">
            04
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-2">
              Opérations Recrutement · Entretiens
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold text-zen-ink leading-tight">
              Entretiens planifiés.<br />
              Gouvernance humaine garantie.
            </h1>
            <p className="text-sm text-zen-muted mt-2 font-sans max-w-2xl">
              Espace centralisé de suivi, préparation et conduite des entretiens candidats. Synchronisation en temps réel avec les agendas et traçabilité complète.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/candidates"
            className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-[2px] bg-zen-ink text-white font-sans text-xs font-bold uppercase tracking-wider hover:bg-zen-ink-2 transition-colors border border-white/15 shadow-sm"
          >
            <span>Dossiers Candidats</span>
            <ArrowRight className="h-3.5 w-3.5 text-zen-lime" />
          </Link>
        </div>
      </div>

      {/* KPI Counter Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 border-t border-l border-zen-line bg-white shadow-xs">
        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-zen-muted tracking-wider block">
            Total Entretiens
          </span>
          <div className="font-display text-2xl sm:text-3xl font-black text-zen-ink mt-1">
            <AnimatedCounter target={initialCounts.total} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">Toutes sessions confondues</p>
        </div>

        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-zen-lime-dark tracking-wider block">
            À Venir
          </span>
          <div className="font-display text-2xl sm:text-3xl font-black text-zen-ink mt-1">
            <AnimatedCounter target={initialCounts.upcoming} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">Sessions programmées</p>
        </div>

        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-amber-700 tracking-wider block">
            Feedback Requis
          </span>
          <div className="font-display text-2xl sm:text-3xl font-black text-amber-700 mt-1">
            <AnimatedCounter target={feedbackRequiredCount} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">
            {feedbackOverdueCount > 0 ? `${feedbackOverdueCount} en retard SLA` : "En attente d'évaluation"}
          </p>
        </div>

        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-zen-green tracking-wider block">
            Terminés
          </span>
          <div className="font-display text-2xl sm:text-3xl font-black text-zen-green mt-1">
            <AnimatedCounter target={initialCounts.completed} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">Sessions accomplies</p>
        </div>
      </div>

      {/* Overdue Feedback Alert Banner */}
      {feedbackOverdueCount > 0 && (
        <div className="p-4 rounded-[2px] border border-rose-300 bg-rose-50 text-rose-900 flex items-center justify-between gap-4 animate-reveal">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-[2px] bg-rose-200 text-rose-800 shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <strong className="font-display text-xs uppercase font-extrabold text-rose-900 block">
                {feedbackOverdueCount} évaluation(s) d&apos;entretien en dépassement de délai (SLA)
              </strong>
              <p className="font-sans text-xs text-rose-800 m-0">
                Des sessions terminées attendent le retour de l&apos;évaluateur. Vous pouvez relancer l&apos;évaluateur ou valider manuellement.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStatusFilter("FEEDBACK_REQUIRED")}
            className="btn-press shrink-0 px-3.5 py-1.5 rounded-[2px] bg-rose-700 text-white font-display text-xs font-bold uppercase tracking-wider hover:bg-rose-800 transition-colors"
          >
            Filtrer ces entretiens
          </button>
        </div>
      )}

      {/* Finder-style Search Card */}
      <div className="relative bg-white border border-zen-line p-5 sm:p-7 before:content-[''] before:absolute before:w-[5px] before:top-[-1px] before:bottom-[-1px] before:left-[-1px] before:bg-zen-lime focus-within:border-zen-ink focus-within:shadow-xs transition-all group">
        <label htmlFor="search-interview-input" className="block font-display font-bold text-xs uppercase tracking-wider text-zen-muted mb-2 group-focus-within:text-zen-ink transition-colors">
          Rechercher un entretien
        </label>
        <div className="search-focus-line relative flex items-center border-b-2 border-zen-line group-focus-within:border-zen-ink transition-colors">
          <input
            id="search-interview-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Nom du candidat, email, intitulé du poste ou format..."
            className="w-full bg-transparent border-none outline-none ring-0 shadow-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 py-2.5 font-display text-lg sm:text-2xl font-bold text-zen-ink placeholder:text-[#c8cdca]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="btn-press px-2.5 py-1 mr-2 rounded-[2px] bg-zen-paper hover:bg-zen-callout text-zen-ink font-display text-[11px] uppercase font-bold tracking-wider transition-colors border border-zen-line"
            >
              Effacer
            </button>
          )}
          <div className="flex items-center px-2 text-zen-muted group-focus-within:text-zen-lime-dark transition-colors">
            <Search className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filter Chips Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 font-sans text-xs">
        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-display text-[10px] uppercase tracking-widest text-zen-muted font-bold mr-1">
            Statut :
          </span>
          {[
            { id: "ALL", label: "Tous" },
            { id: "UPCOMING", label: "À venir" },
            { id: "TODAY", label: "Aujourd'hui" },
            {
              id: "FEEDBACK_REQUIRED",
              label: `Feedback requis (${feedbackRequiredCount})`,
            },
            { id: "COMPLETED", label: "Terminés" },
            { id: "CANCELLED", label: "Annulés" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`pill-press px-3.5 py-1.5 rounded-[2px] text-xs font-display font-bold uppercase tracking-wider transition-all ${
                statusFilter === tab.id
                  ? "bg-zen-ink text-zen-lime border border-white/20 shadow-xs"
                  : "bg-white text-zen-muted border border-zen-line hover:text-zen-ink hover:border-zen-muted"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Format Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-display text-[10px] uppercase tracking-widest text-zen-muted font-bold mr-1">
            Format :
          </span>
          {[
            { id: "ALL", label: "Tous formats" },
            { id: InterviewFormat.TECHNICAL, label: "Technique" },
            { id: InterviewFormat.SCREENING, label: "Préqualification" },
            { id: InterviewFormat.FINAL, label: "Entretien Final" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormatFilter(f.id)}
              className={`pill-press px-2.5 py-1 rounded-[2px] text-[11px] font-display transition-all ${
                formatFilter === f.id
                  ? "bg-zen-lime text-zen-ink font-bold border border-zen-lime-dark"
                  : "bg-white text-zen-muted border border-zen-line hover:text-zen-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count Bar */}
      <div className="flex items-center justify-between text-xs text-zen-muted font-mono border-b border-zen-line pb-2">
        <span>
          Affichage de <strong className="text-zen-ink font-bold">{filteredInterviews.length}</strong> entretien{filteredInterviews.length > 1 ? "s" : ""}
        </span>
        {(searchQuery || statusFilter !== "ALL" || formatFilter !== "ALL") && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-zen-green hover:underline font-display font-bold text-xs uppercase tracking-wider"
          >
            [ Réinitialiser les filtres ]
          </button>
        )}
      </div>

      {/* Structured Technical Table */}
      <section>
        {filteredInterviews.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title={
              searchQuery
                ? "Aucun entretien trouvé pour cette recherche"
                : statusFilter === "FEEDBACK_REQUIRED"
                ? "Aucun feedback en attente"
                : "Aucun entretien répertorié dans cette sélection"
            }
            description={
              searchQuery
                ? "Ajustez vos termes de recherche ou réinitialisez les filtres."
                : statusFilter === "FEEDBACK_REQUIRED"
                ? "Tous les entretiens terminés ont été dûment évalués."
                : "Vous pouvez planifier un nouvel entretien directement depuis le dossier d'un candidat."
            }
            actionLabel="Voir les dossiers candidats"
            actionHref="/candidates"
            resetLabel={searchQuery || statusFilter !== "ALL" || formatFilter !== "ALL" ? "Réinitialiser les filtres" : undefined}
            onReset={resetFilters}
          />
        ) : (
          <>
            {/* Desktop Structured Technical Grid (Table) */}
            <div className="hidden md:block rounded-[2px] border border-zen-line bg-white shadow-xs overflow-hidden">
              <table className="w-full text-left border-collapse table-auto">
                <thead>
                  <tr className="border-b border-zen-line bg-zen-paper font-display text-[11px] uppercase tracking-wider text-zen-muted">
                    <th className="py-3 px-4 font-bold w-[28%]">Candidat & Poste</th>
                    <th className="py-3 px-4 font-bold w-[22%]">Date & Format</th>
                    <th className="py-3 px-4 font-bold w-[20%]">Lieu & Synchronisation</th>
                    <th className="py-3 px-4 font-bold w-[18%]">Statut & Évaluation</th>
                    <th className="py-3 px-4 font-bold text-right w-[12%]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zen-line font-sans text-xs">
                  {filteredInterviews.map((item) => {
                    const isMeetUrl = item.location?.startsWith("http");

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[#fafaf7] transition-colors group"
                      >
                        {/* 1. Candidat & Poste */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-black">
                              {getMonogram(item.candidateName)}
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/entretiens/${item.id}`}
                                className="font-display font-extrabold text-zen-ink hover:text-zen-green hover:underline block truncate text-sm"
                              >
                                {item.candidateName}
                              </Link>
                              <span className="text-[11px] text-zen-muted truncate block">
                                {item.jobTitle}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 2. Date & Format */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1.5 font-mono text-xs text-zen-ink font-semibold">
                              <Clock className="h-3.5 w-3.5 text-zen-muted shrink-0" />
                              <span>{formatDateTime(item.scheduledAt)}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <InterviewFormatBadge format={item.format} size="sm" />
                              <span className="font-mono text-[10px] text-zen-muted">
                                {item.durationMinutes} min
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 3. Lieu & Synchronisation Agenda */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1">
                            {/* Modalité */}
                            <div className="flex items-center gap-1.5 text-zen-ink">
                              {isMeetUrl ? (
                                <a
                                  href={item.location!}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-zen-green hover:underline font-medium truncate max-w-[170px]"
                                  title={`Rejoindre : ${item.location}`}
                                >
                                  <Video className="h-3.5 w-3.5 text-zen-green shrink-0" />
                                  <span className="truncate">Google Meet</span>
                                  <ExternalLink className="h-3 w-3 text-zen-muted shrink-0" />
                                </a>
                              ) : item.location?.includes("Meet") ? (
                                <div className="inline-flex items-center gap-1.5 text-xs text-zen-ink font-medium">
                                  <Video className="h-3.5 w-3.5 text-zen-green shrink-0" />
                                  <span>Google Meet</span>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5 text-xs text-zen-ink">
                                  <MapPin className="h-3.5 w-3.5 text-zen-muted shrink-0" />
                                  <span className="truncate max-w-[150px]" title={item.location || "Non spécifié"}>
                                    {item.location || "Non spécifié"}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Sync telemetry */}
                            {item.workflowEvent ? (
                              item.workflowEvent.status === WorkflowStatus.DISPATCHED ? (
                                <span
                                  title="Événement synchronisé sur Google Calendar"
                                  className="inline-flex items-center gap-1 text-[10px] font-sans text-emerald-700"
                                >
                                  <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                                  <span>Agenda synchronisé</span>
                                </span>
                              ) : (
                                <span
                                  title={item.workflowEvent.error || "Échec de synchronisation Google Calendar"}
                                  className="inline-flex items-center gap-1 text-[10px] font-sans text-rose-700"
                                >
                                  <AlertCircle className="h-3 w-3 shrink-0 text-rose-600" />
                                  <span>Échec sync agenda</span>
                                </span>
                              )
                            ) : (
                              <span className="text-[10px] font-sans text-zen-muted">
                                Non synchronisé
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 4. Statut & Évaluation */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <InterviewUnifiedStatus
                            status={item.status}
                            feedbackState={item.feedbackState}
                            feedbackDueAt={item.feedbackDueAt}
                          />
                        </td>

                        {/* 5. Action Always Visible without horizontal scroll */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Link
                            href={`/entretiens/${item.id}`}
                            className={`btn-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[2px] font-display text-xs font-bold uppercase tracking-wider transition-colors shadow-xs ${
                              item.status === InterviewStatus.COMPLETED &&
                              (item.feedbackState === "PENDING" || item.feedbackState === "OVERDUE")
                                ? "bg-amber-700 text-white hover:bg-amber-800"
                                : "bg-zen-ink text-white hover:bg-zen-ink-2"
                            }`}
                          >
                            <span>
                              {item.status === InterviewStatus.COMPLETED &&
                              (item.feedbackState === "PENDING" || item.feedbackState === "OVERDUE")
                                ? "Évaluer"
                                : "Détails"}
                            </span>
                            <ArrowRight className="h-3 w-3 text-zen-lime group-hover:translate-x-0.5 transition-transform" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Stacked Cards (< 768px) */}
            <div className="md:hidden space-y-3">
              {filteredInterviews.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[2px] border border-zen-line bg-white p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-black">
                        {getMonogram(item.candidateName)}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-display font-bold text-sm text-zen-ink truncate">
                          {item.candidateName}
                        </h4>
                        <span className="text-xs text-zen-muted truncate block">
                          {item.jobTitle}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <InterviewUnifiedStatus
                        status={item.status}
                        feedbackState={item.feedbackState}
                        feedbackDueAt={item.feedbackDueAt}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-zen-line/60">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-display uppercase tracking-wider text-zen-muted block">
                        Date & Heure
                      </span>
                      <span className="font-mono text-zen-ink block font-medium">
                        {formatDateTime(item.scheduledAt)}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      <span className="text-[10px] font-display uppercase tracking-wider text-zen-muted block">
                        Format & Durée
                      </span>
                      <div className="flex items-center gap-1.5">
                        <InterviewFormatBadge format={item.format} size="sm" />
                        <span className="font-mono text-[11px] text-zen-muted">
                          {item.durationMinutes}m
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-zen-line/60">
                    <div className="flex items-center gap-1 text-xs text-zen-muted truncate max-w-[180px]">
                      {item.location?.includes("http") || item.location?.includes("Meet") ? (
                        <Video className="h-3.5 w-3.5 text-zen-green shrink-0" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">{item.location || "Non spécifié"}</span>
                    </div>

                    <Link
                      href={`/entretiens/${item.id}`}
                      className={`btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-[2px] font-display text-xs font-bold uppercase tracking-wider ${
                        item.status === InterviewStatus.COMPLETED &&
                        (item.feedbackState === "PENDING" || item.feedbackState === "OVERDUE")
                          ? "bg-amber-700 text-white hover:bg-amber-800"
                          : "bg-zen-ink text-white hover:bg-zen-ink-2"
                      }`}
                    >
                      <span>
                        {item.status === InterviewStatus.COMPLETED &&
                        (item.feedbackState === "PENDING" || item.feedbackState === "OVERDUE")
                          ? "Évaluer"
                          : "Ouvrir"}
                      </span>
                      <ArrowRight className="h-3 w-3 text-zen-lime" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
