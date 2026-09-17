"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Video,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Send,
  Loader2,
  Info,
  ArrowRight,
} from "lucide-react";
import { InterviewFormat, InterviewStatus } from "@prisma/client";
import { CandidateInterviewItem } from "@/types/interview";
import { ZenSelect } from "@/components/ui/zen-select";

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

interface InterviewSchedulerProps {
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  jobTitle?: string | null;
  initialInterviews?: CandidateInterviewItem[];
  onInterviewScheduled?: (interview: CandidateInterviewItem) => void;
}

export function InterviewScheduler({
  candidateId,
  candidateName,
  candidateEmail,
  jobTitle,
  initialInterviews = [],
  onInterviewScheduled,
}: InterviewSchedulerProps) {
  const [interviews, setInterviews] = useState<CandidateInterviewItem[]>(initialInterviews);
  const [showForm, setShowForm] = useState(false);

  // Form states
  const now = new Date();
  // Default to tomorrow 10:00 AM
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  tomorrow.setHours(10, 0, 0, 0);
  const defaultDateTime = tomorrow.toISOString().slice(0, 16);

  const [scheduledAt, setScheduledAt] = useState(defaultDateTime);
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [format, setFormat] = useState<InterviewFormat>(InterviewFormat.TECHNICAL);
  const [location, setLocation] = useState("Google Meet");
  const [notes, setNotes] = useState("");
  const [recruiterName, setRecruiterName] = useState("Yessine Fakhfakh");
  const [recruiterEmail, setRecruiterEmail] = useState("yecinefakhfakh@gmail.com");

  // Submission states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dispatchOutcome, setDispatchOutcome] = useState<{
    success: boolean;
    status: string;
    error?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setDispatchOutcome(null);
    setIsSubmitting(true);

    try {
      const payload = {
        scheduledAt: new Date(scheduledAt).toISOString(),
        durationMinutes: Number(durationMinutes),
        format,
        location: location.trim() || "Google Meet",
        notes: notes.trim(),
        recruiterName: recruiterName.trim(),
        recruiterEmail: recruiterEmail.trim(),
      };

      const res = await fetch(`/api/candidates/${candidateId}/interviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || "Impossible de planifier l'entretien.");
      }

      const createdInterview: CandidateInterviewItem = {
        id: json.data.id,
        candidateId: json.data.candidateId,
        title: json.data.title,
        scheduledAt: json.data.scheduledAt,
        durationMinutes: json.data.durationMinutes,
        format: json.data.format,
        location: json.data.location,
        status: json.data.status,
        createdAt: json.data.createdAt,
        workflowEvent: json.data.workflowEvent,
      };

      setInterviews([createdInterview, ...interviews]);
      setDispatchOutcome({
        success: json.dispatch?.success ?? false,
        status: json.dispatch?.status ?? "FAILED",
        error: json.dispatch?.error,
      });

      if (onInterviewScheduled) {
        onInterviewScheduled(createdInterview);
      }

      setShowForm(false);
    } catch (err: any) {
      setErrorMessage(err.message || "Une erreur est survenue lors de la planification.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-zen-line p-6 sm:p-8 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-zen-line gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-zen-lime-dark">
              Workflow n8n · Entretien
            </span>
            <span className="font-mono text-[9px] uppercase tracking-wider text-zen-muted bg-zen-paper px-2 py-0.5 rounded-[2px] border border-zen-line">
              W2: INTERVIEW_SCHEDULED
            </span>
          </div>
          <h3 className="font-display text-lg font-extrabold text-zen-ink m-0">
            Planification d&apos;Entretien ({interviews.length})
          </h3>
          <p className="text-xs text-zen-muted font-sans m-0">
            Enregistrement dans l&apos;ATS et orchestration automatique de l&apos;agenda via le workflow n8n.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm(!showForm);
            setErrorMessage(null);
          }}
          className="btn-press inline-flex items-center gap-2 px-5 py-2.5 bg-zen-lime text-zen-ink font-display font-extrabold text-xs uppercase tracking-wider rounded-[2px] hover:bg-zen-lime-dark transition-colors self-start sm:self-center"
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>{showForm ? "Fermer le formulaire" : "Planifier un entretien"}</span>
        </button>
      </div>

      {/* Outcome notification after dispatch */}
      {dispatchOutcome && (
        <div
          className={`p-4 rounded-[2px] border text-xs font-sans flex items-start gap-3 animate-reveal ${dispatchOutcome.success
            ? "bg-emerald-50 border-emerald-300 text-emerald-950"
            : "bg-amber-50 border-amber-300 text-amber-950"
            }`}
        >
          {dispatchOutcome.success ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <span className="font-display font-bold uppercase tracking-wider block">
              {dispatchOutcome.success
                ? "Entretien planifié · Dispatch n8n transmis avec succès"
                : "Entretien planifié dans l'ATS · Erreur de dispatch n8n"}
            </span>
            <p className="m-0 leading-relaxed">
              {dispatchOutcome.success
                ? "Le payload INTERVIEW_SCHEDULED a été accusé réception par le webhook n8n. La création de l'événement Google Calendar est en cours de traitement."
                : `L'entretien a bien été enregistré localement, mais l'appel vers le webhook n8n a échoué (${dispatchOutcome.error || "serveur injoignable"}).`}
            </p>
          </div>
        </div>
      )}

      {/* Error banner */}
      {errorMessage && (
        <div className="p-4 rounded-[2px] border border-zen-danger bg-zen-danger-soft text-zen-danger text-xs font-sans flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span className="font-medium">{errorMessage}</span>
        </div>
      )}

      {/* Guard: No Job Assigned */}
      {!jobTitle && showForm && (
        <div className="p-4 rounded-[2px] bg-amber-50 border-l-4 border-amber-500 text-xs text-amber-900 font-sans flex items-start gap-3">
          <Info className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
          <div>
            <strong>Poste non assigné :</strong> Pour que l&apos;invitation et l&apos;événement Google Calendar comportent le titre de poste exact, veuillez affecter ce candidat à une offre d&apos;emploi avant de planifier.
          </div>
        </div>
      )}

      {/* Scheduling Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-[2px] border border-zen-line bg-zen-paper p-5 sm:p-6 animate-reveal"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Date & Time */}
            <div className="space-y-1.5">
              <label htmlFor="scheduledAt" className="block font-display text-xs uppercase font-bold text-zen-muted">
                Date et Heure de l&apos;entretien *
              </label>
              <div className="relative">
                <input
                  id="scheduledAt"
                  type="datetime-local"
                  required
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
                />
              </div>
            </div>

            {/* Format */}
            <div className="space-y-1.5">
              <label htmlFor="interviewFormat" className="block font-display text-xs uppercase font-bold text-zen-muted">
                Format d&apos;entretien *
              </label>
              <ZenSelect
                id="interviewFormat"
                value={format}
                onChange={(val) => setFormat(val as InterviewFormat)}
                options={FORMAT_OPTIONS}
                size="lg"
                variant="default"
              />
            </div>

            {/* Duration */}
            <div className="space-y-1.5">
              <label htmlFor="durationMinutes" className="block font-display text-xs uppercase font-bold text-zen-muted">
                Durée prévue *
              </label>
              <ZenSelect
                id="durationMinutes"
                value={String(durationMinutes)}
                onChange={(val) => setDurationMinutes(Number(val))}
                options={DURATION_OPTIONS}
                size="lg"
                variant="default"
              />
            </div>

            {/* Location / Meeting URL */}
            <div className="space-y-1.5">
              <label htmlFor="location" className="block font-display text-xs uppercase font-bold text-zen-muted">
                Lieu ou Lien Visioconférence *
              </label>
              <input
                id="location"
                type="text"
                required
                placeholder="Ex : Google Meet (visio) ou Siège ZEN"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
              />
            </div>

            {/* Recruiter Name */}
            <div className="space-y-1.5">
              <label htmlFor="recruiterName" className="block font-display text-xs uppercase font-bold text-zen-muted">
                Nom du recruteur organisateur
              </label>
              <input
                id="recruiterName"
                type="text"
                placeholder="Ex : Sarah (Lead Talent)"
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
              />
            </div>

            {/* Recruiter Email */}
            <div className="space-y-1.5">
              <label htmlFor="recruiterEmail" className="block font-display text-xs uppercase font-bold text-zen-muted">
                Email du recruteur organisateur
              </label>
              <input
                id="recruiterEmail"
                type="email"
                placeholder="recruitment@zen.com"
                value={recruiterEmail}
                onChange={(e) => setRecruiterEmail(e.target.value)}
                className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
              />
            </div>
          </div>

          {/* Notes / Agenda */}
          <div className="space-y-1.5">
            <label htmlFor="interviewNotes" className="block font-display text-xs uppercase font-bold text-zen-muted">
              Notes de cadrage ou ordre du jour (transmis à n8n)
            </label>
            <textarea
              id="interviewNotes"
              rows={2}
              placeholder="Ex : Revue du parcours technique, validation des cas d'automatisation n8n et questions d'architecture."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-[2px] border border-zen-line bg-white p-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none leading-relaxed"
            />
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-zen-line">
            <div className="text-[11px] text-zen-muted font-sans">
              Destinataire invité : <strong className="text-zen-ink">{candidateEmail}</strong>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="pill-press px-4 py-2 text-xs font-display font-bold text-zen-muted hover:text-zen-ink"
              >
                Annuler
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-press inline-flex items-center gap-2.5 px-6 py-2.5 bg-zen-lime text-zen-ink font-display font-extrabold text-xs uppercase tracking-wider rounded-[2px] hover:bg-zen-lime-dark disabled:opacity-50 transition-all"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-zen-ink" />
                    <span>Orchestration en cours...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5 text-zen-ink" />
                    <span>Confirmer & Transmettre à n8n →</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Scheduled Interviews List */}
      <div className="space-y-3">
        {interviews.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-zen-line p-8 text-center font-sans text-xs text-zen-muted">
            Aucun entretien planifié pour ce candidat pour le moment.
          </div>
        ) : (
          interviews.map((item) => {
            const dateObj = new Date(item.scheduledAt);
            const formattedDate = dateObj.toLocaleDateString("fr-FR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            });
            const formattedTime = dateObj.toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
            });

            const status = item.workflowEvent?.status;
            const isDispatched = status === "DISPATCHED";
            const isFailed = status === "FAILED";

            return (
              <article
                key={item.id}
                className="card-lift rounded-[2px] border border-zen-line bg-white p-5 space-y-3 hover:border-zen-ink transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-zen-line text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="font-display font-extrabold text-sm text-zen-ink">
                      {item.title}
                    </span>
                    <span className="px-2 py-0.5 rounded-[2px] text-[10px] font-display font-bold uppercase tracking-wider bg-zen-paper border border-zen-line text-zen-green">
                      {item.format}
                    </span>
                  </div>

                  {/* Automation Status Badge */}
                  <div className="flex items-center gap-2">
                    {isDispatched && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] bg-emerald-50 text-emerald-800 border border-emerald-300 font-display text-[10px] font-bold uppercase tracking-wider">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                        <span>Dispatch n8n Réussi</span>
                      </span>
                    )}
                    {isFailed && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] bg-amber-50 text-amber-800 border border-amber-300 font-display text-[10px] font-bold uppercase tracking-wider">
                        <AlertTriangle className="h-3 w-3 text-amber-700" />
                        <span>Échec Dispatch n8n</span>
                      </span>
                    )}
                    {!item.workflowEvent && (
                      <span className="px-2.5 py-0.5 rounded-[2px] bg-zen-paper text-zen-muted border border-zen-line font-display text-[10px] font-bold uppercase tracking-wider">
                        Consigné Localement
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-sans text-zen-muted">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-zen-green shrink-0" />
                    <span className="text-zen-ink font-medium capitalize">{formattedDate} à {formattedTime}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-zen-green shrink-0" />
                    <span>Durée : <strong className="text-zen-ink">{item.durationMinutes} min</strong></span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Video className="h-3.5 w-3.5 text-zen-green shrink-0" />
                    <span className="truncate">{item.location || "Google Meet"}</span>
                  </div>
                </div>

                {/* Sub-note on calendar creation */}
                {isDispatched && (
                  <p className="text-[11px] text-[#788882] font-sans m-0 pt-1">
                    ℹ️ Payload transmis à n8n. Création de l&apos;événement Google Calendar en cours (attendee : {candidateEmail}).
                  </p>
                )}

                {isFailed && item.workflowEvent?.error && (
                  <p className="text-[11px] text-amber-800 font-sans m-0 pt-1">
                    ⚠️ Erreur n8n : {item.workflowEvent.error}
                  </p>
                )}

                <div className="pt-2 border-t border-zen-line flex items-center justify-between">
                  <Link
                    href={`/entretiens/${item.id}`}
                    className="btn-press inline-flex items-center gap-1.5 text-xs font-display font-bold text-zen-ink hover:text-zen-green transition-colors"
                  >
                    <span>Détails & Préparation de l&apos;entretien</span>
                    <ArrowRight className="h-3 w-3 text-zen-lime-dark" />
                  </Link>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
