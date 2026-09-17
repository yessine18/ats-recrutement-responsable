"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
  X,
} from "lucide-react";
import { InterviewFormat } from "@prisma/client";
import { ZenSelect } from "@/components/ui/zen-select";

export const FORMAT_OPTIONS = [
  { value: InterviewFormat.TECHNICAL, label: "Technique & Étude de cas", badge: "TECH", description: "Évaluation des compétences et stack" },
  { value: InterviewFormat.SCREENING, label: "Pré-qualification RH", badge: "RH", description: "Motivation, parcours & prétentions" },
  { value: InterviewFormat.FINAL, label: "Entretien Décisionnel", badge: "FINAL", description: "Échange avec les fondateurs & direction" },
];

export const DURATION_OPTIONS = [
  { value: "15", label: "15 minutes", description: "Point rapide préliminaire" },
  { value: "30", label: "30 minutes", description: "Screening RH standard" },
  { value: "45", label: "45 minutes", description: "Entretien technique standard" },
  { value: "60", label: "60 minutes", description: "Entretien approfondi" },
  { value: "90", label: "90 minutes", description: "Session complète avec mise en situation" },
];

interface RescheduleInterviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  scheduledAt: string;
  onScheduledAtChange: (val: string) => void;
  format: InterviewFormat;
  onFormatChange: (val: InterviewFormat) => void;
  durationMinutes: number;
  onDurationMinutesChange: (val: number) => void;
  location: string;
  onLocationChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  isSubmitting: boolean;
  error: string | null;
}

export function RescheduleInterviewModal({
  isOpen,
  onClose,
  onSubmit,
  scheduledAt,
  onScheduledAtChange,
  format,
  onFormatChange,
  durationMinutes,
  onDurationMinutesChange,
  location,
  onLocationChange,
  notes,
  onNotesChange,
  isSubmitting,
  error,
}: RescheduleInterviewModalProps) {
  if (!isOpen) return null;

  return (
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
            onClick={onClose}
            className="rounded-[2px] p-1.5 text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-[2px] border border-zen-danger bg-zen-danger-soft text-zen-danger text-xs font-sans flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4 font-sans text-xs">
          <div className="space-y-1.5">
            <label htmlFor="modalScheduledAt" className="block font-display text-xs uppercase font-bold text-zen-muted">
              Date et Heure *
            </label>
            <input
              id="modalScheduledAt"
              type="datetime-local"
              required
              value={scheduledAt}
              onChange={(e) => onScheduledAtChange(e.target.value)}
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
                value={format}
                onChange={(val) => onFormatChange(val as InterviewFormat)}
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
                value={String(durationMinutes)}
                onChange={(val) => onDurationMinutesChange(Number(val))}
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
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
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
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              className="w-full rounded-[2px] border border-zen-line bg-white p-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-zen-line">
            <button
              type="button"
              onClick={onClose}
              className="pill-press px-4 py-2 text-xs font-display font-bold text-zen-muted hover:text-zen-ink"
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-press inline-flex items-center gap-2 px-5 py-2.5 bg-zen-lime text-zen-ink font-display font-extrabold text-xs uppercase tracking-wider rounded-[2px] hover:bg-zen-lime-dark disabled:opacity-50 transition-all"
            >
              {isSubmitting ? (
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
  );
}

interface CancelInterviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  candidateName: string;
  candidateEmail: string;
  isSubmitting: boolean;
}

export function CancelInterviewModal({
  isOpen,
  onClose,
  onConfirm,
  candidateName,
  candidateEmail,
  isSubmitting,
}: CancelInterviewModalProps) {
  if (!isOpen) return null;

  return (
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
            onClick={onClose}
            className="rounded-[2px] p-1 text-zen-muted hover:text-zen-ink hover:bg-zen-paper"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="font-sans text-xs text-zen-muted leading-relaxed m-0">
          Êtes-vous sûr de vouloir annuler cet entretien pour <strong>{candidateName}</strong> ?
        </p>
        <div className="bg-zen-paper p-3 rounded-[2px] border border-zen-line font-sans text-xs space-y-1.5 text-zen-ink">
          <div className="flex items-center gap-1.5 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-zen-danger" />
            <span>L&apos;événement Google Calendar sera supprimé.</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-zen-danger" />
            <span>Un email d&apos;annulation automatique sera envoyé au candidat ({candidateEmail}).</span>
          </div>
          <div className="flex items-center gap-1.5 text-zen-muted text-[11px]">
            <span>L&apos;entretien restera archivé dans l&apos;historique de l&apos;ATS (statut ANNULÉ).</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-zen-line">
          <button
            type="button"
            onClick={onClose}
            className="pill-press px-4 py-2 text-xs font-display font-bold text-zen-muted hover:text-zen-ink"
          >
            Retour
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="btn-press inline-flex items-center gap-2 px-4 py-2 bg-zen-danger text-white font-display font-bold text-xs uppercase tracking-wider rounded-[2px] hover:bg-[#c93b2b] disabled:opacity-50 transition-all"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : null}
            <span>Confirmer l&apos;annulation</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface ManualResolveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  candidateName: string;
  authorName: string;
  onAuthorNameChange: (val: string) => void;
  content: string;
  onContentChange: (val: string) => void;
  isSubmitting: boolean;
  error: string | null;
}

export function ManualResolveModal({
  isOpen,
  onClose,
  onSubmit,
  candidateName,
  authorName,
  onAuthorNameChange,
  content,
  onContentChange,
  isSubmitting,
  error,
}: ManualResolveModalProps) {
  if (!isOpen) return null;

  return (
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
            onClick={onClose}
            className="rounded-[2px] p-1.5 text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="font-sans text-xs text-zen-muted leading-relaxed m-0">
          Saisissez la synthèse d&apos;évaluation pour clôturer le SLA et consigner le retour d&apos;entretien dans le dossier de <strong>{candidateName}</strong>.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
              Nom du Recruteur / Signataire
            </label>
            <input
              type="text"
              required
              value={authorName}
              onChange={(e) => onAuthorNameChange(e.target.value)}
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
              value={content}
              onChange={(e) => onContentChange(e.target.value)}
              placeholder="Points forts, réserves, adéquation au poste, recommandation pour la suite..."
              className="w-full p-3 text-xs font-sans rounded-[2px] border border-zen-line bg-white focus:outline-none focus:border-zen-ink transition-colors leading-relaxed resize-y"
            />
          </div>

          {error && (
            <div className="p-3 bg-zen-danger-soft border border-[#d9553f] rounded-[2px] text-xs font-sans text-zen-danger flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-zen-line">
            <button
              type="button"
              onClick={onClose}
              className="pill-press px-4 py-2 text-xs font-display font-bold text-zen-muted hover:text-zen-ink"
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !content.trim()}
              className="btn-press inline-flex items-center gap-2 px-5 py-2.5 bg-zen-ink text-white font-display font-bold text-xs uppercase tracking-wider rounded-[2px] hover:bg-zen-ink-2 disabled:opacity-50 transition-all shadow-xs"
            >
              {isSubmitting ? (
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
  );
}

interface ExtendSlaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  extendDays: number;
  onExtendDaysChange: (val: number) => void;
  isSubmitting: boolean;
  error: string | null;
}

export function ExtendSlaModal({
  isOpen,
  onClose,
  onSubmit,
  extendDays,
  onExtendDaysChange,
  isSubmitting,
  error,
}: ExtendSlaModalProps) {
  if (!isOpen) return null;

  return (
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
            onClick={onClose}
            className="rounded-[2px] p-1.5 text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="font-sans text-xs text-zen-muted leading-relaxed m-0">
          Accordez un délai supplémentaire à l&apos;évaluateur avant nouvelle escalade ou relance automatique.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="block font-display text-xs font-bold uppercase tracking-wider text-zen-ink">
              Nombre de jours supplémentaires
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[2, 3, 5, 7].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => onExtendDaysChange(days)}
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
                onChange={(e) => onExtendDaysChange(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 text-xs font-mono rounded-[2px] border border-zen-line bg-white focus:outline-none focus:border-zen-ink transition-colors"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-zen-danger-soft border border-[#d9553f] rounded-[2px] text-xs font-sans text-zen-danger flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-zen-line">
            <button
              type="button"
              onClick={onClose}
              className="pill-press px-4 py-2 text-xs font-display font-bold text-zen-muted hover:text-zen-ink"
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={isSubmitting || extendDays < 1}
              className="btn-press inline-flex items-center gap-2 px-5 py-2.5 bg-zen-ink text-white font-display font-bold text-xs uppercase tracking-wider rounded-[2px] hover:bg-zen-ink-2 disabled:opacity-50 transition-all shadow-xs"
            >
              {isSubmitting ? (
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
  );
}
