"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Video,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  User,
  Users,
  Briefcase,
  HelpCircle,
  FileText,
  Sparkles,
  Loader2,
  Mail,
  Phone,
  Edit3,
  X,
  Send,
} from "lucide-react";
import { InterviewDetailData } from "@/types/interview";
import { InterviewStatusBadge, InterviewFormatBadge } from "@/components/ui/status-badge";
import { InterviewFormat, InterviewStatus, WorkflowStatus } from "@prisma/client";
import { ZenSelect } from "@/components/ui/zen-select";
import { formatSlaRemaining, formatSlaOverdue } from "@/lib/sla-utils";

const FORMAT_OPTIONS = [
  { value: InterviewFormat.TECHNICAL, label: "Technique & Étude de cas", badge: "TECH", description: "Évaluation des compétences et stack" },
  { value: InterviewFormat.SCREENING, label: "Pré-qualification RH", badge: "RH", description: "Motivation, parcours & prétentions" },
  { value: InterviewFormat.FINAL, label: "Entretien Décisionnel", badge: "FINAL", description: "Échange avec les fondateurs & direction" },
];

const DURATION_OPTIONS = [
  { value: "15", label: "15 minutes", description: "Point rapide préliminaire" },
  { value: "30", label: "30 minutes", description: "Screening RH standard" },
  { value: "45", label: "45 minutes", description: "Entretien technique standard" },
  { value: "60", label: "60 minutes", description: "Entretien approfondi" },
  { value: "90", label: "90 minutes", description: "Session complète avec mise en situation" },
];

interface InterviewDetailViewProps {
  interview: InterviewDetailData;
}

const toDateTimeLocalValue = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
  } catch {
    return "";
  }
};

export function InterviewDetailView({ interview: initialData }: InterviewDetailViewProps) {
  const [interview, setInterview] = useState<InterviewDetailData>(initialData);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"questions" | "criteria">("questions");

  // Edit / Reschedule Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editScheduledAt, setEditScheduledAt] = useState("");
  const [editDurationMinutes, setEditDurationMinutes] = useState(45);
  const [editFormat, setEditFormat] = useState<InterviewFormat>(InterviewFormat.TECHNICAL);
  const [editLocation, setEditLocation] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Cancellation Modal states
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Slice 3D: Recruiter Feedback Actions States & Handlers
  const [showManualResolveModal, setShowManualResolveModal] = useState(false);
  const [manualNoteContent, setManualNoteContent] = useState("");
  const [manualAuthorName, setManualAuthorName] = useState("Yessine Fakhfakh");
  const [isSubmittingManualResolve, setIsSubmittingManualResolve] = useState(false);
  const [manualResolveError, setManualResolveError] = useState<string | null>(null);

  const [showExtendSlaModal, setShowExtendSlaModal] = useState(false);
  const [extendDays, setExtendDays] = useState(3);
  const [isSubmittingExtendSla, setIsSubmittingExtendSla] = useState(false);
  const [extendSlaError, setExtendSlaError] = useState<string | null>(null);

  const [isSubmittingReminder, setIsSubmittingReminder] = useState(false);

  const handleRequestReminder = async () => {
    if (isSubmittingReminder) return;
    try {
      setIsSubmittingReminder(true);
      const res = await fetch(`/api/interviews/${interview.id}/feedback-actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REQUEST_REMINDER" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Impossible d'envoyer la relance.");
      }
      setActionSuccessMessage("Relance d'évaluation transmise avec succès à l'évaluateur.");
    } catch (err: any) {
      setStatusError(err.message || "Erreur lors de la relance.");
    } finally {
      setIsSubmittingReminder(false);
    }
  };

  const handleManualResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingManualResolve) return;
    try {
      setIsSubmittingManualResolve(true);
      setManualResolveError(null);
      const res = await fetch(`/api/interviews/${interview.id}/feedback-actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RESOLVE_MANUALLY",
          note: manualNoteContent,
          authorName: manualAuthorName,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Impossible d'enregistrer l'évaluation manuelle.");
      }
      if (json.data?.note) {
        setInterview((prev) => ({
          ...prev,
          candidate: {
            ...prev.candidate,
            notes: [json.data.note, ...(prev.candidate.notes || [])],
          },
        }));
      }
      setShowManualResolveModal(false);
      setManualNoteContent("");
      setActionSuccessMessage("Évaluation manuelle validée et enregistrée dans le dossier candidat.");
    } catch (err: any) {
      setManualResolveError(err.message || "Erreur lors de la validation.");
    } finally {
      setIsSubmittingManualResolve(false);
    }
  };

  const handleExtendSlaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingExtendSla) return;
    try {
      setIsSubmittingExtendSla(true);
      setExtendSlaError(null);
      const res = await fetch(`/api/interviews/${interview.id}/feedback-actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "EXTEND_SLA",
          additionalDays: Number(extendDays),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Impossible de prolonger le délai.");
      }
      if (json.data?.feedbackDueAt) {
        setInterview((prev) => ({
          ...prev,
          feedbackDueAt: json.data.feedbackDueAt,
        }));
      }
      setShowExtendSlaModal(false);
      setActionSuccessMessage(`Le délai de retour d'évaluation a été prolongé de ${extendDays} jour(s).`);
    } catch (err: any) {
      setExtendSlaError(err.message || "Erreur lors de la prolongation du SLA.");
    } finally {
      setIsSubmittingExtendSla(false);
    }
  };

  const openEditModal = () => {
    setEditScheduledAt(toDateTimeLocalValue(interview.scheduledAt));
    setEditDurationMinutes(interview.durationMinutes);
    setEditFormat(interview.format);
    setEditLocation(interview.location || "Google Meet");
    setEditNotes("");
    setEditError(null);
    setShowEditModal(true);
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingEdit) return;

    try {
      setIsSubmittingEdit(true);
      setEditError(null);

      const payload = {
        scheduledAt: new Date(editScheduledAt).toISOString(),
        durationMinutes: Number(editDurationMinutes),
        format: editFormat,
        location: editLocation.trim() || "Google Meet",
        notes: editNotes.trim(),
      };

      const res = await fetch(`/api/interviews/${interview.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Impossible de modifier l'entretien.");
      }

      setInterview((prev) => ({
        ...prev,
        scheduledAt: json.data.scheduledAt,
        durationMinutes: json.data.durationMinutes,
        format: json.data.format,
        location: json.data.location,
        workflowEvent: json.data.workflowEvent
          ? {
              id: json.data.workflowEvent.id,
              status: json.data.workflowEvent.status,
              createdAt: json.data.workflowEvent.createdAt,
              error: null,
            }
          : prev.workflowEvent,
      }));

      setShowEditModal(false);
      setActionSuccessMessage(
        "L'entretien a été replanifié avec succès. L'agenda Google Calendar a été mis à jour et le candidat a reçu l'email de confirmation."
      );
    } catch (err: any) {
      setEditError(err.message || "Erreur lors de la modification de l'entretien.");
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleStatusChange = async (newStatus: InterviewStatus) => {
    if (statusUpdating) return;
    try {
      setStatusUpdating(true);
      setStatusError(null);

      const res = await fetch(`/api/interviews/${interview.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Impossible de mettre à jour le statut.");
      }

      setInterview((prev) => ({
        ...prev,
        status: json.data.status,
        completedAt: json.data.completedAt ?? (newStatus === InterviewStatus.COMPLETED ? new Date().toISOString() : prev.completedAt),
        feedbackDueAt: json.data.feedbackDueAt ?? json.data.interview?.feedbackDueAt ?? prev.feedbackDueAt,
        workflowEvent: json.data.workflowEvent
          ? {
              id: json.data.workflowEvent.id,
              status: json.data.workflowEvent.status,
              createdAt: json.data.workflowEvent.createdAt,
              error: null,
            }
          : prev.workflowEvent,
      }));

      setShowCancelModal(false);
      if (newStatus === InterviewStatus.CANCELLED) {
        setActionSuccessMessage(
          "L'entretien a été annulé. L'événement Google Calendar a été supprimé et l'email d'annulation a été transmis au candidat."
        );
      } else if (newStatus === InterviewStatus.COMPLETED) {
        setActionSuccessMessage(
          "L'entretien a été marqué comme terminé. Le workflow d'évaluation post-entretien a été déclenché."
        );
      }
    } catch (err: any) {
      setStatusError(err.message || "Erreur réseau lors de la mise à jour.");
    } finally {
      setStatusUpdating(false);
    }
  };

  const formatDateTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return new Intl.DateTimeFormat("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch {
      return isoString;
    }
  };

  const candidate = interview.candidate;

  // Determine feedback status based on Candidate Notes:
  // Note counts as feedback if createdAt >= completedAt (or scheduledAt if not completed)
  const feedbackCutoff = interview.completedAt
    ? new Date(interview.completedAt)
    : new Date(interview.scheduledAt);

  const feedbackNotes = (candidate.notes || []).filter(
    (n) => new Date(n.createdAt) >= feedbackCutoff
  );

  const hasFeedback = feedbackNotes.length > 0;
  const latestFeedbackDate = hasFeedback ? feedbackNotes[0].createdAt : null;

  const interviewer = interview.participants.find(
    (p) => p.role === "INTERVIEWER"
  );

  const now = new Date();
  const feedbackDueDate = interview.feedbackDueAt
    ? new Date(interview.feedbackDueAt)
    : null;

  const isCompleted = interview.status === InterviewStatus.COMPLETED;
  const isOverdue =
    isCompleted &&
    !hasFeedback &&
    feedbackDueDate !== null &&
    now.getTime() > feedbackDueDate.getTime();

  const remainingText = feedbackDueDate ? formatSlaRemaining(feedbackDueDate, now) : "";
  const overdueText = feedbackDueDate ? formatSlaOverdue(feedbackDueDate, now) : "";

  return (
    <div className="w-full flex flex-col animate-reveal relative">
      {/* Signature ZEN Full-Width Specification Hero Banner */}
      <section className="w-full bg-zen-ink text-white py-10 sm:py-12 border-b border-zen-ink-2 relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-zen-lime/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 space-y-6 relative z-10">
          {/* Top Breadcrumb & Status Badges */}
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <Link
              href="/entretiens"
              className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.06em] text-white/70 hover:text-zen-lime transition-colors group"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              <span>Retour aux entretiens</span>
            </Link>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-display uppercase tracking-wider text-white/60 mr-1">
                Réf. <span className="font-mono text-zen-lime">{interview.id.slice(0, 8)}</span>
              </span>
              <InterviewStatusBadge status={interview.status} size="sm" />
              <InterviewFormatBadge format={interview.format} size="sm" />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              {/* Eyebrow */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="w-10 h-[2px] bg-zen-lime inline-block" />
                <span className="text-[11px] uppercase tracking-[0.14em] font-display font-extrabold text-zen-lime">
                  FICHE D&apos;ENTRETIEN & PRÉPARATION
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
                <span className="font-mono text-xs text-white/70 capitalize">
                  {formatDateTime(interview.scheduledAt)}
                </span>
                {interview.status === InterviewStatus.COMPLETED && interview.completedAt && (
                  <>
                    <span className="h-1.5 w-1.5 rounded-full bg-zen-lime" />
                    <span className="font-mono text-xs text-zen-lime font-bold">
                      Terminé le : {formatDateTime(interview.completedAt)}
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold text-white leading-tight">
                {candidate.fullName}
              </h1>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="font-display font-bold text-xs text-white bg-white/10 px-3 py-1 rounded-[2px] border border-white/15 flex items-center gap-2">
                  <Briefcase className="h-3.5 w-3.5 text-zen-lime" />
                  <span>{candidate.job?.title || "Poste non assigné"}</span>
                </span>
                {candidate.job?.department && (
                  <span className="text-xs text-white/70 font-sans">
                    Département : {candidate.job.department}
                  </span>
                )}
              </div>
            </div>

            {/* Recruiter Status Action Controls */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0 bg-zen-ink-2 p-4 rounded-[2px] border border-white/12">
              <span className="font-display text-[10px] uppercase tracking-widest text-zen-lime font-bold block">
                CONDUITE RECRUTEUR
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {interview.status === InterviewStatus.SCHEDULED && (
                  <>
                    <button
                      type="button"
                      disabled={statusUpdating}
                      onClick={openEditModal}
                      className="btn-press inline-flex items-center gap-1.5 px-3 py-2 rounded-[2px] bg-white/10 text-white hover:text-zen-lime hover:border-zen-lime border border-white/20 text-xs font-display font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-zen-lime" />
                      <span>Modifier</span>
                    </button>
                    <button
                      type="button"
                      disabled={statusUpdating}
                      onClick={() => handleStatusChange(InterviewStatus.COMPLETED)}
                      className="btn-press inline-flex items-center gap-1.5 px-3 py-2 rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-lime/90 transition-colors disabled:opacity-50"
                    >
                      {statusUpdating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>Marquer terminé</span>
                    </button>
                    <button
                      type="button"
                      disabled={statusUpdating}
                      onClick={() => setShowCancelModal(true)}
                      className="btn-press inline-flex items-center gap-1.5 px-3 py-2 rounded-[2px] bg-white/10 text-white hover:text-zen-danger hover:border-zen-danger border border-white/20 text-xs font-display font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                    >
                      <span>Annuler l&apos;entretien</span>
                    </button>
                  </>
                )}

                {interview.status === InterviewStatus.COMPLETED && (
                  <span className="text-xs font-display text-zen-lime font-bold px-3 py-2 bg-zen-lime/10 rounded-[2px] border border-zen-lime/30 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-zen-lime" />
                    <span>Entretien Terminé</span>
                  </span>
                )}

                {interview.status === InterviewStatus.CANCELLED && (
                  <span className="text-xs font-display text-white/60 font-semibold px-3 py-2 bg-white/5 rounded-[2px] border border-white/10">
                    Entretien Annulé (Historique conservé)
                  </span>
                )}

                {interview.status === InterviewStatus.DECLINED && (
                  <span className="text-xs font-display text-white/60 font-semibold px-3 py-2 bg-white/5 rounded-[2px] border border-white/10">
                    Entretien Décliné
                  </span>
                )}
              </div>

              {statusError && (
                <p className="text-[11px] text-zen-danger font-sans mt-1">
                  {statusError}
                </p>
              )}
            </div>
          </div>

          {/* Success Notification Banner */}
          {actionSuccessMessage && (
            <div className="p-3.5 rounded-[2px] border border-zen-lime/40 bg-zen-lime/10 text-zen-lime text-xs font-sans flex items-center justify-between gap-3 animate-reveal">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-zen-lime shrink-0" />
                <span className="font-medium">{actionSuccessMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionSuccessMessage(null)}
                className="text-white/60 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Quick Metadata Bar inside dark Hero */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-white/12 text-xs font-sans">
            <div className="space-y-1">
              <span className="font-display text-[10px] uppercase tracking-wider text-white/60 block">
                DURÉE PRÉVUE
              </span>
              <div className="flex items-center gap-1.5 font-mono text-white font-semibold">
                <Clock className="h-4 w-4 text-zen-lime" />
                <span>{interview.durationMinutes} minutes</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="font-display text-[10px] uppercase tracking-wider text-white/60 block">
                CANAL DE RENCONTRE
              </span>
              <div className="flex items-center gap-1.5 text-white font-medium truncate">
                {interview.location?.includes("http") || interview.location?.includes("Meet") ? (
                  <Video className="h-4 w-4 text-zen-lime shrink-0" />
                ) : (
                  <MapPin className="h-4 w-4 text-white/60 shrink-0" />
                )}
                <span className="truncate">{interview.location || "Non renseigné"}</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="font-display text-[10px] uppercase tracking-wider text-white/60 block">
                SYNCHRONISATION N8N
              </span>
              {interview.workflowEvent ? (
                interview.workflowEvent.status === WorkflowStatus.DISPATCHED ? (
                  <div className="flex items-center gap-1.5 text-zen-lime font-display text-xs font-bold">
                    <CheckCircle2 className="h-4 w-4 text-zen-lime shrink-0" />
                    <span>Synchronisé avec n8n</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[#fca5a5] font-display text-xs font-bold" title={interview.workflowEvent.error || ""}>
                    <AlertTriangle className="h-4 w-4 text-[#fca5a5] shrink-0" />
                    <span>Échec synchronisation n8n</span>
                  </div>
                )
              ) : (
                <span className="text-white/60 font-sans">En attente</span>
              )}
            </div>

            <div className="space-y-1">
              <span className="font-display text-[10px] uppercase tracking-wider text-white/60 block">
                STATUT DU FEEDBACK
              </span>
              {hasFeedback ? (
                <div className="flex items-center gap-1.5 text-zen-lime font-display text-xs font-bold">
                  <CheckCircle2 className="h-4 w-4 text-zen-lime shrink-0" />
                  <span>Feedback validé</span>
                </div>
              ) : isOverdue ? (
                <div className="flex items-center gap-1.5 text-red-400 font-display text-xs font-bold">
                  <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                  <span>En retard ({overdueText})</span>
                </div>
              ) : isCompleted ? (
                <div className="flex items-center gap-1.5 text-white/80 font-sans text-xs">
                  <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
                  <span>En attente ({remainingText})</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-white/60 font-sans text-xs">
                  <span>Non requis avant complétion</span>
                </div>
              )}
              {latestFeedbackDate && (
                <span className="text-[10px] text-white/60 font-mono block">
                  Dernier : {formatDateTime(latestFeedbackDate)}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Overdue Feedback SLA Alert Banner */}
      {isOverdue && (
        <section className="w-full bg-red-500/10 border-b border-red-500/30 py-4 px-6 sm:px-10 lg:px-12 animate-reveal">
          <div className="max-w-[1360px] mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-[2px] bg-red-500/20 text-red-600 mt-0.5 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-xs font-black uppercase tracking-wider text-red-700 bg-red-100 px-2 py-0.5 rounded-[2px] border border-red-200">
                    SLA Dépassé · {overdueText}
                  </span>
                  <span className="text-xs text-zen-muted font-sans font-medium">
                    Échéance initiale : {feedbackDueDate ? formatDateTime(feedbackDueDate.toISOString()) : "Non définie"}
                  </span>
                </div>
                <p className="text-xs text-zen-ink font-sans max-w-2xl leading-relaxed">
                  L&apos;évaluateur assigné (<strong>{interviewer?.name || "Interviewer"}</strong> &lt;{interviewer?.email || "email non renseigné"}&gt;) n&apos;a pas encore soumis son évaluation. Conformément aux principes éthiques de recrutement responsable, aucune décision automatisée n&apos;est prise. Une action du recruteur est requise.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
              <button
                type="button"
                disabled={isSubmittingReminder}
                onClick={handleRequestReminder}
                className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] bg-zen-ink text-white font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-ink-2 transition-colors disabled:opacity-50 shadow-xs"
              >
                {isSubmittingReminder ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-zen-lime" />
                ) : (
                  <Send className="h-3.5 w-3.5 text-zen-lime" />
                )}
                <span>Relancer l&apos;évaluateur</span>
              </button>

              <button
                type="button"
                onClick={() => setShowManualResolveModal(true)}
                className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] bg-white border border-zen-line text-zen-ink font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-callout transition-colors shadow-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-zen-green" />
                <span>Valider manuellement</span>
              </button>

              <button
                type="button"
                onClick={() => setShowExtendSlaModal(true)}
                className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] bg-white border border-zen-line text-zen-ink font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-callout transition-colors shadow-xs"
              >
                <Clock className="h-3.5 w-3.5 text-zen-muted" />
                <span>Prolonger le délai</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Main Content Area */}
      <section className="w-full bg-zen-paper py-10 lg:py-14">
        <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (8 cols): Interactive Tabs for Questions & Criteria */}
          <div className="lg:col-span-8 space-y-6">
            {/* Tab Navigation */}
            <div className="flex items-center gap-2 border-b border-zen-line pb-px">
              <button
                type="button"
                onClick={() => setActiveTab("questions")}
                className={`btn-press flex items-center gap-2 px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                  activeTab === "questions"
                    ? "border-zen-lime-dark text-zen-ink bg-white shadow-xs"
                    : "border-transparent text-zen-muted hover:text-zen-ink hover:bg-white/50"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-zen-lime-dark" />
                <span>Questions d&apos;Entretien ({candidate.interviewQuestions?.length || 0})</span>
              </button>

              {candidate.assessments && candidate.assessments.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("criteria")}
                  className={`btn-press flex items-center gap-2 px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                    activeTab === "criteria"
                      ? "border-zen-lime-dark text-zen-ink bg-white shadow-xs"
                      : "border-transparent text-zen-muted hover:text-zen-ink hover:bg-white/50"
                  }`}
                >
                  <Briefcase className="h-3.5 w-3.5 text-zen-muted" />
                  <span>Critères Évalués ({candidate.assessments.length})</span>
                </button>
              )}
            </div>

            {/* TAB 1: Interview Preparation & Questions */}
            {activeTab === "questions" && (
              <section className="rounded-[2px] border border-zen-line bg-white p-6 space-y-6 shadow-xs">
                <div className="flex items-center justify-between border-b border-zen-line pb-4">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-zen-lime-dark" />
                      <span className="font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
                        Questions Ciblées par l&apos;IA Factuelle
                      </span>
                    </div>
                    <p className="text-xs text-zen-muted font-sans">
                      Générées à partir des critères du poste et des zones d&apos;ambiguïté identifiées dans le CV.
                    </p>
                  </div>

                  {/* Responsible AI Badge */}
                  <span className="text-[10px] font-display font-bold uppercase tracking-wider bg-zen-callout text-zen-lime-dark px-2 py-1 rounded-[2px] border border-zen-lime-dark shrink-0">
                    Aide à la Décision Humaine
                  </span>
                </div>

                {candidate.interviewQuestions && candidate.interviewQuestions.length > 0 ? (
                  <div className="space-y-4">
                    {candidate.interviewQuestions.map((q, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-[2px] border border-zen-line bg-zen-paper/40 space-y-2.5 hover:border-zen-lime-dark transition-colors"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-display text-[10px] font-black text-zen-ink uppercase tracking-widest bg-zen-callout px-2 py-0.5 rounded-[2px] border border-zen-lime-dark">
                            QUESTION 0{idx + 1}
                          </span>
                          {q.relatedCriterionTitle && (
                            <span className="font-mono text-[11px] text-zen-muted truncate">
                              Critère lié : <strong className="text-zen-ink">{q.relatedCriterionTitle}</strong>
                            </span>
                          )}
                        </div>

                        <p className="font-sans text-sm font-semibold text-zen-ink leading-relaxed">
                          « {q.question} »
                        </p>

                        {q.rationale && (
                          <div className="pt-2 border-t border-zen-line/60 flex items-start gap-2 text-xs text-zen-muted font-sans">
                            <HelpCircle className="h-3.5 w-3.5 text-zen-lime-dark shrink-0 mt-0.5" />
                            <span><strong>Objectif recruteur :</strong> {q.rationale}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 rounded-[2px] border border-dashed border-zen-line text-center space-y-2">
                    <HelpCircle className="h-6 w-6 text-zen-muted mx-auto" />
                    <p className="font-display text-xs font-bold text-zen-ink">
                      Aucune question d&apos;entretien IA pré-générée
                    </p>
                    <p className="text-xs text-zen-muted max-w-sm mx-auto font-sans">
                      Les questions d&apos;entretien ciblées sont générées lors de l&apos;évaluation du dossier candidat vis-à-vis des critères du poste.
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* TAB 2: Job Criteria & Evidence Quotes */}
            {activeTab === "criteria" && candidate.assessments && candidate.assessments.length > 0 && (
              <section className="rounded-[2px] border border-zen-line bg-white p-6 space-y-6 shadow-xs">
                <div className="flex items-center justify-between border-b border-zen-line pb-4">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
                    Évaluation des Critères du Poste ({candidate.assessments.length})
                  </span>
                  <span className="text-xs font-mono text-zen-muted">
                    Preuves factuelles extraites du CV
                  </span>
                </div>

                <div className="space-y-3">
                  {candidate.assessments.map((a) => (
                    <div
                      key={a.id}
                      className="p-3.5 rounded-[2px] border border-zen-line bg-white space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-display text-xs font-bold text-zen-ink">
                          {a.criterionTitle}
                        </span>
                        <span
                          className={`text-[10px] font-display font-bold uppercase px-2 py-0.5 rounded-[2px] ${
                            a.status === "FOUND"
                              ? "bg-zen-callout text-zen-green border border-zen-lime-dark"
                              : a.status === "NOT_FOUND"
                              ? "bg-zen-danger-soft text-zen-danger border border-[#d9553f]"
                              : "bg-zen-paper text-zen-muted border border-zen-line"
                          }`}
                        >
                          {a.status === "FOUND" ? "Trouvé" : a.status === "NOT_FOUND" ? "Non trouvé" : "Ambigu"}
                        </span>
                      </div>

                      <p className="font-sans text-xs text-zen-muted leading-relaxed">
                        {a.explanation}
                      </p>

                      {a.evidenceQuotes && a.evidenceQuotes.length > 0 && (
                        <div className="pt-2 border-t border-zen-line/50 text-[11px] font-mono text-zen-ink-2 bg-zen-paper/60 p-2 rounded-[2px]">
                          <span className="font-display text-[9px] uppercase tracking-wider text-zen-muted block mb-0.5">
                            Extrait textuel verbatim :
                          </span>
                          « {a.evidenceQuotes[0]} »
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Column (4 cols): Candidate Profile & Recruiter Notes */}
          <div className="lg:col-span-4 space-y-6">
            {/* Candidate Dossier Overview Card */}
            <section className="rounded-[2px] border border-zen-line bg-white p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-zen-line pb-3">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
                  Fiche Candidat
                </span>
                <User className="h-4 w-4 text-zen-muted" />
              </div>

              <div className="space-y-3 font-sans text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] font-display uppercase tracking-wider text-zen-muted block">
                    NOM & CONTACT
                  </span>
                  <p className="font-display font-bold text-sm text-zen-ink">
                    {candidate.fullName}
                  </p>
                  <div className="flex items-center gap-1.5 text-zen-muted">
                    <Mail className="h-3 w-3 shrink-0" />
                    <span className="truncate">{candidate.email}</span>
                  </div>
                  {candidate.phone && (
                    <div className="flex items-center gap-1.5 text-zen-muted">
                      <Phone className="h-3 w-3 shrink-0" />
                      <span>{candidate.phone}</span>
                    </div>
                  )}
                </div>

                {candidate.factualSummary && (
                  <div className="space-y-1 pt-2 border-t border-zen-line/60">
                    <span className="text-[10px] font-display uppercase tracking-wider text-zen-muted block">
                      SYNTHÈSE FACTUELLE
                    </span>
                    <p className="text-xs text-zen-ink leading-relaxed line-clamp-4">
                      {candidate.factualSummary}
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-zen-line">
                <Link
                  href={`/candidates/${candidate.id}`}
                  className="btn-press flex items-center justify-center gap-2 w-full py-2.5 rounded-[2px] bg-zen-ink text-white font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-ink-2 transition-colors border border-white/10"
                >
                  <span>Dossier Candidat Complet</span>
                  <ExternalLink className="h-3.5 w-3.5 text-zen-lime" />
                </Link>
              </div>
            </section>

            {/* Participants Card */}
            <section className="rounded-[2px] border border-zen-line bg-white p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-zen-line pb-3">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
                  Participants ({interview.participants.length})
                </span>
                <Users className="h-4 w-4 text-zen-muted" />
              </div>

              <div className="space-y-2.5">
                {interview.participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 text-xs font-sans p-2 rounded-[2px] bg-zen-paper/60 border border-zen-line"
                  >
                    <div className="min-w-0">
                      <span className="font-display font-bold text-zen-ink block truncate">
                        {p.name}
                      </span>
                      <span className="text-[11px] text-zen-muted block truncate">
                        {p.email}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono uppercase text-zen-muted shrink-0">
                      {p.role === "CANDIDATE" ? "Candidat" : "Recruteur"}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* SLA & Feedback Governance Card */}
            {isCompleted && (
              <section className="rounded-[2px] border border-zen-line bg-white p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-zen-line pb-3">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
                    Gouvernance SLA & Feedback
                  </span>
                  <Clock className="h-4 w-4 text-zen-muted" />
                </div>

                <div className="space-y-3 text-xs font-sans">
                  <div className="flex items-center justify-between">
                    <span className="text-zen-muted">Statut de l&apos;évaluation :</span>
                    {hasFeedback ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-[2px] font-mono text-[11px] font-bold border border-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        Validé
                      </span>
                    ) : isOverdue ? (
                      <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2 py-0.5 rounded-[2px] font-mono text-[11px] font-bold border border-red-200">
                        <AlertTriangle className="h-3 w-3" />
                        En retard ({overdueText})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-[2px] font-mono text-[11px] font-bold border border-amber-200">
                        <Clock className="h-3 w-3" />
                        En attente ({remainingText})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-zen-muted">Échéance SLA :</span>
                    <span className="font-mono text-zen-ink font-semibold">
                      {feedbackDueDate ? formatDateTime(feedbackDueDate.toISOString()) : "Après clôture de l'entretien"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-zen-muted">Évaluateur responsable :</span>
                    <span className="font-display font-semibold text-zen-ink truncate max-w-[170px]" title={interviewer?.name || "Non assigné"}>
                      {interviewer?.name || "Non assigné"}
                    </span>
                  </div>

                  {!hasFeedback && (
                    <div className="pt-2 border-t border-zen-line flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={isSubmittingReminder}
                        onClick={handleRequestReminder}
                        className="btn-press w-full py-2 px-3 rounded-[2px] bg-zen-ink text-white font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-zen-ink-2 disabled:opacity-50 transition-colors"
                      >
                        {isSubmittingReminder ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-zen-lime" />
                        ) : (
                          <Send className="h-3.5 w-3.5 text-zen-lime" />
                        )}
                        <span>Relancer l&apos;évaluateur</span>
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setShowManualResolveModal(true)}
                          className="btn-press py-1.5 px-2 rounded-[2px] bg-zen-paper border border-zen-line text-zen-ink font-display text-[11px] font-bold uppercase tracking-wider hover:bg-zen-callout text-center"
                        >
                          Valider manuellement
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowExtendSlaModal(true)}
                          className="btn-press py-1.5 px-2 rounded-[2px] bg-zen-paper border border-zen-line text-zen-ink font-display text-[11px] font-bold uppercase tracking-wider hover:bg-zen-callout text-center"
                        >
                          Prolonger délai
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Recruiter Notes Card */}
            <section className="rounded-[2px] border border-zen-line bg-white p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-zen-line pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
                    Notes du Recruteur ({candidate.notes?.length || 0})
                  </span>
                  {interview.status === "COMPLETED" && (
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded-[2px] text-[10px] font-mono font-medium ${
                        hasFeedback
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {hasFeedback ? "Feedback rédigé" : "En attente"}
                    </span>
                  )}
                </div>
                <FileText className="h-4 w-4 text-zen-muted" />
              </div>

              {candidate.notes && candidate.notes.length > 0 ? (
                <div className="space-y-3">
                  {candidate.notes.map((note) => (
                    <div
                      key={note.id}
                      className="p-3 rounded-[2px] border border-zen-line bg-zen-paper/40 space-y-1.5 text-xs font-sans"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-zen-muted">
                        <span>{note.authorName}</span>
                        <span>{new Date(note.createdAt).toLocaleDateString("fr-FR")}</span>
                      </div>
                      <p className="text-zen-ink whitespace-pre-wrap leading-relaxed">
                        {note.content}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zen-muted font-sans text-center py-4">
                  Aucune note rédigée pour le moment.
                </p>
              )}
            </section>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* MODAL: MODIFIER / REPLANIFIER L'ENTRETIEN                                 */}
      {/* ========================================================================= */}
      {showEditModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zen-ink/70 backdrop-blur-xs animate-reveal"
        >
          <div className="relative w-full max-w-lg rounded-[2px] border border-zen-line bg-white p-6 sm:p-7 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-zen-line">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-zen-lime-dark block">
                  ENTRETIEN · PLANIFIÉ
                </span>
                <h3 className="font-display text-lg font-extrabold text-zen-ink m-0">
                  Modifier ou replanifier l&apos;entretien
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-[2px] p-1.5 text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="p-3.5 rounded-[2px] border border-zen-danger bg-zen-danger-soft text-zen-danger text-xs font-sans flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="font-medium">{editError}</span>
              </div>
            )}

            <form onSubmit={handleRescheduleSubmit} className="space-y-4 font-sans text-xs">
              <div className="space-y-1.5">
                <label htmlFor="modalScheduledAt" className="block font-display text-xs uppercase font-bold text-zen-muted">
                  Date et Heure *
                </label>
                <input
                  id="modalScheduledAt"
                  type="datetime-local"
                  required
                  value={editScheduledAt}
                  onChange={(e) => setEditScheduledAt(e.target.value)}
                  className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="modalInterviewFormat" className="block font-display text-xs uppercase font-bold text-zen-muted">
                    Format d&apos;entretien *
                  </label>
                  <ZenSelect
                    id="modalInterviewFormat"
                    value={editFormat}
                    onChange={(val) => setEditFormat(val as InterviewFormat)}
                    options={FORMAT_OPTIONS}
                    size="md"
                    variant="default"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="modalDurationMinutes" className="block font-display text-xs uppercase font-bold text-zen-muted">
                    Durée prévue *
                  </label>
                  <ZenSelect
                    id="modalDurationMinutes"
                    value={String(editDurationMinutes)}
                    onChange={(val) => setEditDurationMinutes(Number(val))}
                    options={DURATION_OPTIONS}
                    size="md"
                    variant="default"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="modalLocation" className="block font-display text-xs uppercase font-bold text-zen-muted">
                  Lieu ou Lien Visioconférence *
                </label>
                <input
                  id="modalLocation"
                  type="text"
                  required
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="modalNotes" className="block font-display text-xs uppercase font-bold text-zen-muted">
                  Notes ou ordre du jour de replanification (transmis à n8n)
                </label>
                <textarea
                  id="modalNotes"
                  rows={2}
                  placeholder="Ex : Replanifié suite à la demande du candidat."
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-[2px] border border-zen-line bg-white p-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-zen-line">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="pill-press px-4 py-2 text-xs font-display font-bold text-zen-muted hover:text-zen-ink"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingEdit}
                  className="btn-press inline-flex items-center gap-2 px-5 py-2.5 bg-zen-lime text-zen-ink font-display font-extrabold text-xs uppercase tracking-wider rounded-[2px] hover:bg-zen-lime-dark disabled:opacity-50 transition-all"
                >
                  {isSubmittingEdit ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-zen-ink" />
                      <span>Replanification en cours...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5 text-zen-ink" />
                      <span>Enregistrer & Synchroniser →</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CONFIRMATION D'ANNULATION D'ENTRETIEN                              */}
      {/* ========================================================================= */}
      {showCancelModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zen-ink/70 backdrop-blur-xs animate-reveal"
        >
          <div className="relative w-full max-w-md rounded-[2px] border border-zen-line bg-white p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zen-line">
              <div className="space-y-0.5">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-zen-danger block">
                  ACTION IRRÉVERSIBLE
                </span>
                <h3 className="font-display text-base font-extrabold text-zen-ink m-0">
                  Annuler l&apos;entretien
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="rounded-[2px] p-1 text-zen-muted hover:text-zen-ink hover:bg-zen-paper"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="font-sans text-xs text-zen-muted leading-relaxed m-0">
              Êtes-vous sûr de vouloir annuler cet entretien pour <strong>{candidate.fullName}</strong> ?
            </p>
            <div className="bg-zen-paper p-3 rounded-[2px] border border-zen-line font-sans text-xs space-y-1.5 text-zen-ink">
              <div className="flex items-center gap-1.5 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-zen-danger" />
                <span>L&apos;événement Google Calendar sera supprimé.</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-zen-danger" />
                <span>Un email d&apos;annulation automatique sera envoyé au candidat ({candidate.email}).</span>
              </div>
              <div className="flex items-center gap-1.5 text-zen-muted text-[11px]">
                <span>L&apos;entretien restera archivé dans l&apos;historique de l&apos;ATS (statut ANNULÉ).</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zen-line">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="pill-press px-4 py-2 text-xs font-display font-bold text-zen-muted hover:text-zen-ink"
              >
                Retour
              </button>

              <button
                type="button"
                disabled={statusUpdating}
                onClick={() => handleStatusChange(InterviewStatus.CANCELLED)}
                className="btn-press inline-flex items-center gap-2 px-4 py-2 bg-zen-danger text-white font-display font-bold text-xs uppercase tracking-wider rounded-[2px] hover:bg-[#c93b2b] disabled:opacity-50 transition-all"
              >
                {statusUpdating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                <span>Confirmer l&apos;annulation</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: VALIDATION MANUELLE DE L'ÉVALUATION (RESOLVE_MANUALLY)             */}
      {/* ========================================================================= */}
      {showManualResolveModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zen-ink/70 backdrop-blur-xs animate-reveal"
        >
          <div className="relative w-full max-w-lg rounded-[2px] border border-zen-line bg-white p-6 sm:p-7 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-zen-line">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-zen-lime-dark block">
                  ACTION HUMAINE · RECRUTEUR
                </span>
                <h3 className="font-display text-lg font-extrabold text-zen-ink m-0">
                  Valider manuellement l&apos;évaluation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowManualResolveModal(false)}
                className="rounded-[2px] p-1.5 text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="font-sans text-xs text-zen-muted leading-relaxed m-0">
              Saisissez la synthèse d&apos;évaluation pour clôturer le SLA et consigner le retour d&apos;entretien dans le dossier de <strong>{candidate.fullName}</strong>.
            </p>

            <form onSubmit={handleManualResolveSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
                  Nom du Recruteur / Signataire
                </label>
                <input
                  type="text"
                  required
                  value={manualAuthorName}
                  onChange={(e) => setManualAuthorName(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-sans rounded-[2px] border border-zen-line bg-white focus:outline-none focus:border-zen-ink transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
                  Notes d&apos;évaluation & Synthèse d&apos;entretien
                </label>
                <textarea
                  required
                  rows={5}
                  value={manualNoteContent}
                  onChange={(e) => setManualNoteContent(e.target.value)}
                  placeholder="Points forts, réserves, adéquation au poste, recommandation pour la suite..."
                  className="w-full p-3 text-xs font-sans rounded-[2px] border border-zen-line bg-white focus:outline-none focus:border-zen-ink transition-colors leading-relaxed resize-y"
                />
              </div>

              {manualResolveError && (
                <div className="p-3 bg-zen-danger-soft border border-[#d9553f] rounded-[2px] text-xs font-sans text-zen-danger flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{manualResolveError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zen-line">
                <button
                  type="button"
                  onClick={() => setShowManualResolveModal(false)}
                  className="pill-press px-4 py-2 text-xs font-display font-bold text-zen-muted hover:text-zen-ink"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingManualResolve || !manualNoteContent.trim()}
                  className="btn-press inline-flex items-center gap-2 px-5 py-2.5 bg-zen-ink text-white font-display font-bold text-xs uppercase tracking-wider rounded-[2px] hover:bg-zen-ink-2 disabled:opacity-50 transition-all shadow-xs"
                >
                  {isSubmittingManualResolve ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-zen-lime" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-zen-lime" />
                  )}
                  <span>Enregistrer & Valider</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PROLONGER LE DÉLAI D'ÉVALUATION (EXTEND_SLA)                       */}
      {/* ========================================================================= */}
      {showExtendSlaModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zen-ink/70 backdrop-blur-xs animate-reveal"
        >
          <div className="relative w-full max-w-md rounded-[2px] border border-zen-line bg-white p-6 sm:p-7 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-zen-line">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-zen-lime-dark block">
                  ACTION HUMAINE · RECRUTEUR
                </span>
                <h3 className="font-display text-lg font-extrabold text-zen-ink m-0">
                  Prolonger le délai d&apos;évaluation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowExtendSlaModal(false)}
                className="rounded-[2px] p-1.5 text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="font-sans text-xs text-zen-muted leading-relaxed m-0">
              Accordez un délai supplémentaire à l&apos;évaluateur avant nouvelle escalade ou relance automatique.
            </p>

            <form onSubmit={handleExtendSlaSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="block font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
                  Nombre de jours supplémentaires
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[2, 3, 5, 7].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setExtendDays(days)}
                      className={`btn-press py-2 text-xs font-mono font-bold rounded-[2px] border transition-all ${
                        extendDays === days
                          ? "bg-zen-ink text-white border-zen-ink"
                          : "bg-zen-paper border-zen-line text-zen-ink hover:bg-zen-callout"
                      }`}
                    >
                      +{days}j
                    </button>
                  ))}
                </div>
                <div className="pt-2">
                  <span className="text-[11px] text-zen-muted font-sans block mb-1">
                    Ou saisie personnalisée (jours) :
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={extendDays}
                    onChange={(e) => setExtendDays(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-2 text-xs font-mono rounded-[2px] border border-zen-line bg-white focus:outline-none focus:border-zen-ink transition-colors"
                  />
                </div>
              </div>

              {extendSlaError && (
                <div className="p-3 bg-zen-danger-soft border border-[#d9553f] rounded-[2px] text-xs font-sans text-zen-danger flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{extendSlaError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zen-line">
                <button
                  type="button"
                  onClick={() => setShowExtendSlaModal(false)}
                  className="pill-press px-4 py-2 text-xs font-display font-bold text-zen-muted hover:text-zen-ink"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingExtendSla || extendDays < 1}
                  className="btn-press inline-flex items-center gap-2 px-5 py-2.5 bg-zen-ink text-white font-display font-bold text-xs uppercase tracking-wider rounded-[2px] hover:bg-zen-ink-2 disabled:opacity-50 transition-all shadow-xs"
                >
                  {isSubmittingExtendSla ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-zen-lime" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-zen-lime" />
                  )}
                  <span>Prolonger de {extendDays} jour(s)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
