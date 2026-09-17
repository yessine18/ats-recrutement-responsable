"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  AlertCircle,
  Edit3,
  Cpu,
} from "lucide-react";
import { AssessmentStatus } from "@prisma/client";
import { InterviewQuestionItem } from "@/types/assessment";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { ZenSelect } from "@/components/ui/zen-select";

export interface CriterionAssessmentItem {
  id: string;
  criterionId: string;
  criterionTitle: string;
  criterionCategory: string;
  criterionImportance: string;
  status: AssessmentStatus;
  explanation: string;
  evidenceQuotes: string[];
  isHumanOverridden: boolean;
  humanOverrideNotes?: string | null;
  updatedAt: string;
}

export interface JobSimple {
  id: string;
  title: string;
  department: string;
  location: string;
  criteriaCount?: number;
}

interface AssessmentTabProps {
  candidateId: string;
  candidateName?: string;
  job: JobSimple | null;
  assessments: CriterionAssessmentItem[];
  interviewQuestions?: InterviewQuestionItem[];
  onAssessmentsUpdated?: (newAssessments: CriterionAssessmentItem[]) => void;
}

export function AssessmentTab({
  candidateId,
  job,
  assessments: initialAssessments,
  interviewQuestions: initialInterviewQuestions,
  onAssessmentsUpdated,
}: AssessmentTabProps) {
  const [assessments, setAssessments] = useState<CriterionAssessmentItem[]>(initialAssessments);
  const [availableJobs, setAvailableJobs] = useState<JobSimple[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>(job?.id || "");
  const [isAssessing, setIsAssessing] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [assessmentError, setAssessmentError] = useState<string | null>(null);

  // Expandable criteria state
  const [expandedId, setExpandedId] = useState<string | null>(initialAssessments[0]?.id || null);

  // Manual override modal/form state
  const [overrideTarget, setOverrideTarget] = useState<CriterionAssessmentItem | null>(null);
  const [overrideStatus, setOverrideStatus] = useState<AssessmentStatus>(AssessmentStatus.FOUND);
  const [overrideNotes, setOverrideNotes] = useState("");
  const [isSubmittingOverride, setIsSubmittingOverride] = useState(false);

  // Interview Questions state
  const [interviewQuestions, setInterviewQuestions] = useState<InterviewQuestionItem[]>(
    initialInterviewQuestions || []
  );
  const [copiedQuestionIdx, setCopiedQuestionIdx] = useState<number | null>(null);
  const [copiedEvidenceIdx, setCopiedEvidenceIdx] = useState<string | null>(null);

  // Fetch all jobs for assignment selector
  useEffect(() => {
    async function loadJobs() {
      try {
        const res = await fetch("/api/jobs");
        const data = await res.json();
        if (res.ok && data.success) {
          setAvailableJobs(
            data.data.map((j: any) => ({
              id: j.id,
              title: j.title,
              department: j.department,
              location: j.location,
              criteriaCount: j._count?.criteria || 0,
            }))
          );
        }
      } catch {
        // Background load error
      }
    }
    loadJobs();
  }, []);

  const handleAssignJob = async (jobId: string) => {
    if (!jobId) return;
    setIsAssigning(true);
    setAssessmentError(null);

    try {
      const res = await fetch(`/api/candidates/${candidateId}/assign-job`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Impossible d'associer le candidat au poste.");
      }

      setSelectedJobId(jobId);
      if (assessments.length === 0) {
        await handleRunAssessment(jobId);
      }
    } catch (err: any) {
      setAssessmentError(err.message);
    } finally {
      setIsAssigning(false);
    }
  };

  const handleRunAssessment = async (overrideJobId?: string) => {
    const targetJob = overrideJobId || selectedJobId;
    if (!targetJob) {
      setAssessmentError("Veuillez sélectionner une offre d'emploi avant de lancer l'évaluation.");
      return;
    }

    setIsAssessing(true);
    setAssessmentError(null);

    try {
      const res = await fetch(`/api/candidates/${candidateId}/assess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: targetJob }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de l'évaluation des critères.");
      }

      const result = data.data;
      const newAssessments = result.assessments || [];
      setAssessments(newAssessments);
      if (onAssessmentsUpdated) {
        onAssessmentsUpdated(newAssessments);
      }
      if (result.interviewQuestions && result.interviewQuestions.length > 0) {
        setInterviewQuestions(result.interviewQuestions);
      }
      if (newAssessments.length > 0) {
        setExpandedId(newAssessments[0].id);
      }
    } catch (err: any) {
      setAssessmentError(err.message);
    } finally {
      setIsAssessing(false);
    }
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTarget || !overrideNotes.trim()) return;

    setIsSubmittingOverride(true);
    try {
      const res = await fetch(`/api/assessments/${overrideTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: overrideStatus,
          humanOverrideNotes: overrideNotes.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Impossible d'enregistrer la modification manuelle.");
      }

      const updated = assessments.map((a) =>
        a.id === overrideTarget.id
          ? {
              ...a,
              status: overrideStatus,
              isHumanOverridden: true,
              humanOverrideNotes: overrideNotes.trim(),
            }
          : a
      );
      setAssessments(updated);
      if (onAssessmentsUpdated) {
        onAssessmentsUpdated(updated);
      }

      setOverrideTarget(null);
      setOverrideNotes("");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmittingOverride(false);
    }
  };

  const handleCopyQuestion = (idx: number, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedQuestionIdx(idx);
    setTimeout(() => setCopiedQuestionIdx(null), 2000);
  };

  const handleCopyEvidence = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEvidenceIdx(id);
    setTimeout(() => setCopiedEvidenceIdx(null), 2000);
  };

  // Coverage statistics
  const foundCount = assessments.filter((a) => a.status === "FOUND").length;
  const unclearCount = assessments.filter((a) => a.status === "UNCLEAR").length;
  const notFoundCount = assessments.filter((a) => a.status === "NOT_FOUND").length;

  return (
    <div className="space-y-10 animate-reveal">
      {/* Association & Launch Bar (.finder-card style) */}
      <div className="relative bg-white border border-zen-line p-6 sm:p-8 before:content-[''] before:absolute before:w-[5px] before:top-[-1px] before:bottom-[-1px] before:left-[-1px] before:bg-zen-lime">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-1">
            <span className="text-[11px] uppercase font-display font-bold text-zen-muted tracking-wider block">
              Association Poste & Évaluation
            </span>
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-zen-ink m-0">
              Analyse des Critères Sans Notation Numérique
            </h2>
            <p className="text-xs text-zen-muted font-sans m-0">
              Chaque critère est confronté aux preuves textuelles extraites du CV. Zéro score global d&apos;adéquation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[280px] sm:min-w-[340px]">
              <ZenSelect
                value={selectedJobId}
                onChange={(val) => handleAssignJob(val)}
                disabled={isAssigning || isAssessing}
                placeholder="Sélectionner une offre d'emploi..."
                options={availableJobs.map((j) => ({
                  value: j.id,
                  label: `${j.title} (${j.department})`,
                  description: `${j.criteriaCount} critères définis`,
                  badge: `${j.criteriaCount} CRITÈRES`,
                }))}
                size="lg"
                variant="default"
              />
            </div>

            {selectedJobId && (
              <button
                type="button"
                onClick={() => handleRunAssessment()}
                disabled={isAssessing}
                className="btn-press inline-flex items-center gap-2.5 px-6 min-h-[44px] bg-zen-lime text-zen-ink font-display font-extrabold text-xs uppercase tracking-wider hover:bg-zen-lime-dark transition-all rounded-[2px] disabled:opacity-50"
              >
                {isAssessing ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-zen-ink border-t-transparent animate-spin" />
                    <span>Analyse en cours...</span>
                  </>
                ) : (
                  <>
                    <Cpu className="h-4 w-4 text-zen-ink" />
                    <span>{assessments.length > 0 ? "Réévaluer les critères →" : "Lancer l'évaluation →"}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {assessmentError && (
          <div className="mt-4 rounded-[2px] border border-zen-danger bg-zen-danger-soft p-3.5 font-display text-xs text-zen-danger flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-zen-danger" />
            <span>{assessmentError}</span>
          </div>
        )}
      </div>

      {/* Coverage Matrix (Zero Scoring, Zero Percentage Match) */}
      {assessments.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-l border-zen-line">
            <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
              <span className="text-[10px] uppercase font-display font-bold text-zen-muted tracking-wider block">
                Total Critères Définis
              </span>
              <div className="font-display text-3xl font-extrabold text-zen-ink mt-1">
                <AnimatedCounter target={assessments.length} />
              </div>
              <p className="text-[11px] text-zen-muted font-sans mt-1">Exigés pour le poste</p>
            </div>

            <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
              <span className="text-[10px] uppercase font-display font-bold text-zen-green tracking-wider block">
                Preuves Trouvées [FOUND]
              </span>
              <div className="font-display text-3xl font-extrabold text-zen-green mt-1">
                <AnimatedCounter target={foundCount} />
              </div>
              <p className="text-[11px] text-zen-muted font-sans mt-1">Attestées textuellement</p>
            </div>

            <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
              <span className="text-[10px] uppercase font-display font-bold text-amber-700 tracking-wider block">
                À Clarifier [UNCLEAR]
              </span>
              <div className="font-display text-3xl font-extrabold text-amber-700 mt-1">
                <AnimatedCounter target={unclearCount} />
              </div>
              <p className="text-[11px] text-zen-muted font-sans mt-1">Mention partielle ou ambiguë</p>
            </div>

            <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
              <span className="text-[10px] uppercase font-display font-bold text-zen-muted tracking-wider block">
                Non Mentionné [NOT_FOUND]
              </span>
              <div className="font-display text-3xl font-extrabold text-zen-muted mt-1">
                <AnimatedCounter target={notFoundCount} />
              </div>
              <p className="text-[11px] text-zen-muted font-sans mt-1">Absent du document fourni</p>
            </div>
          </div>

          <div className="p-4 rounded-[2px] bg-zen-callout border-l-4 border-zen-lime-dark flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-sans text-zen-ink">
            <span>
              ℹ️ Le statut <strong>NOT_FOUND</strong> signifie uniquement qu&apos;aucune preuve textuelle n&apos;a été relevée dans le document. Cela ne constitue jamais un motif d&apos;exclusion automatique.
            </span>
            <span className="font-display font-extrabold text-zen-green uppercase tracking-wider shrink-0">
              Gouvernance 100% Humaine
            </span>
          </div>
        </div>
      )}

      {/* Criteria Detailed Breakdown (.score-list from ZEN site) */}
      {assessments.length > 0 && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4">
            <span className="font-display font-extrabold text-zen-lime-dark text-base pt-1">
              01
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-1">
                Matrice des Compétences
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-zen-ink m-0">
                Analyse Détaillée Critère par Critère
              </h2>
            </div>
          </div>

          <div className="ml-0 md:ml-[60px] space-y-4">
            {assessments.map((a, idx) => {
              const isExpanded = expandedId === a.id;

              return (
                <div
                  key={a.id}
                  className="bg-white border border-zen-line transition-colors"
                >
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : a.id)}
                    className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none"
                  >
                    <div className="flex items-start sm:items-center gap-4 min-w-0">
                      <span className="font-display font-extrabold text-sm text-zen-lime-dark">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-display font-extrabold text-base text-zen-ink m-0">
                            {a.criterionTitle}
                          </h3>
                          <span className="font-display text-[10px] uppercase font-bold px-2 py-0.5 rounded-[2px] bg-zen-paper border border-zen-line text-zen-green">
                            {a.criterionCategory}
                          </span>
                          <span
                            className={`font-display text-[10px] uppercase font-bold px-2 py-0.5 rounded-[2px] ${
                              a.criterionImportance === "REQUIRED"
                                ? "bg-zen-ink text-white"
                                : "bg-zen-paper border border-zen-line text-zen-muted"
                            }`}
                          >
                            {a.criterionImportance === "REQUIRED" ? "Requis" : "Souhaité"}
                          </span>
                        </div>
                        {a.isHumanOverridden && (
                          <div className="font-sans text-xs text-zen-green font-bold flex items-center gap-1.5 pt-0.5">
                            <Sparkles className="h-3.5 w-3.5 text-zen-lime-dark" />
                            <span>[ Surcharge manuelle recruteur : {a.humanOverrideNotes} ]</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 self-end sm:self-center font-display">
                      {/* Technical Status Badge */}
                      {a.status === "FOUND" && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[2px] border border-zen-lime-dark bg-zen-callout text-zen-green font-bold text-xs uppercase tracking-wider">
                          <span className="h-2 w-2 rounded-full bg-zen-green" />
                          <span>Preuve trouvée</span>
                        </span>
                      )}
                      {a.status === "UNCLEAR" && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[2px] border border-amber-400 bg-amber-50 text-amber-900 font-bold text-xs uppercase tracking-wider">
                          <span className="h-2 w-2 rounded-full bg-amber-600" />
                          <span>À clarifier</span>
                        </span>
                      )}
                      {a.status === "NOT_FOUND" && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[2px] border border-zen-line bg-zen-paper text-zen-muted font-bold text-xs uppercase tracking-wider">
                          <span className="h-2 w-2 rounded-full bg-zen-muted" />
                          <span>Non mentionné</span>
                        </span>
                      )}

                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-zen-muted" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-zen-muted" />
                      )}
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="px-6 pb-6 pt-3 border-t border-zen-line bg-[#fafaf7] space-y-4 font-sans text-xs animate-fadeIn">
                      <div className="space-y-1.5">
                        <span className="font-display font-bold text-[11px] uppercase tracking-wider text-zen-muted block">
                          Justification Factuelle de l&apos;IA :
                        </span>
                        <p className="text-zen-ink leading-relaxed bg-white p-4 rounded-[2px] border border-zen-line font-sans m-0 text-sm">
                          {a.explanation}
                        </p>
                      </div>

                      {/* Evidence Quotes in .ai-policy callout theme */}
                      {a.evidenceQuotes && a.evidenceQuotes.length > 0 && (
                        <div className="space-y-2">
                          <span className="font-display font-bold text-[11px] uppercase tracking-wider text-zen-muted block">
                            Citations Verbatim Extraites ({a.evidenceQuotes.length}) :
                          </span>
                          <div className="space-y-2">
                            {a.evidenceQuotes.map((q, qIdx) => (
                              <div
                                key={qIdx}
                                className="flex items-start justify-between gap-3 p-3.5 rounded-[2px] bg-zen-callout border-l-4 border-zen-lime-dark font-sans text-xs text-zen-ink"
                              >
                                <p className="italic leading-relaxed m-0">&ldquo;{q}&rdquo;</p>
                                <button
                                  type="button"
                                  onClick={() => handleCopyEvidence(`${a.id}-${qIdx}`, q)}
                                  className="text-zen-muted hover:text-zen-ink uppercase text-[10px] shrink-0 font-display font-bold"
                                  title="Copier la citation"
                                >
                                  {copiedEvidenceIdx === `${a.id}-${qIdx}` ? (
                                    <Check className="h-3.5 w-3.5 text-zen-green" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Manual Override Trigger */}
                      <div className="pt-3 flex justify-end border-t border-zen-line">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOverrideTarget(a);
                            setOverrideStatus(a.status);
                            setOverrideNotes(a.humanOverrideNotes || "");
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-[2px] border border-zen-line bg-white text-zen-ink hover:border-zen-ink font-display text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-zen-green" />
                          <span>Modifier manuellement cette évaluation</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Targeted Interview Questions (AI-04) (.framework-grid style) */}
      {interviewQuestions.length > 0 && (
        <section className="space-y-6 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4">
            <span className="font-display font-extrabold text-zen-lime-dark text-base pt-1">
              02
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-1">
                Préparation de l&apos;Entretien
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-zen-ink m-0">
                Questions Ciblées Formulées par l&apos;IA ({interviewQuestions.length})
              </h2>
              <p className="text-xs text-zen-muted font-sans mt-1">
                Questions professionnelles et situationnelles conçues pour clarifier les points en suspens.
              </p>
            </div>
          </div>

          <div className="ml-0 md:ml-[60px] grid grid-cols-1 md:grid-cols-2 border-t border-l border-zen-line">
            {interviewQuestions.map((q, qIdx) => (
              <article
                key={qIdx}
                className="p-6 bg-white border-r border-b border-zen-line space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-zen-muted font-display uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-zen-green">Q{qIdx + 1}</span>
                      <span className="font-bold text-zen-ink truncate max-w-[220px]">
                        [{q.relatedCriterionTitle}]
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyQuestion(qIdx, q.question)}
                      className="hover:text-zen-ink uppercase font-bold text-[11px]"
                      title="Copier la question"
                    >
                      {copiedQuestionIdx === qIdx ? (
                        <span className="text-zen-green font-bold">Copié ✓</span>
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <h3 className="font-display font-extrabold text-base text-zen-ink leading-relaxed m-0">
                    &ldquo;{q.question}&rdquo;
                  </h3>
                </div>

                <div className="pt-3 border-t border-zen-line font-sans text-xs text-zen-muted leading-relaxed">
                  <strong className="font-display text-[10px] uppercase tracking-wider text-zen-ink block mb-1">
                    Objectif Recruteur :
                  </strong>
                  {q.rationale}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Recruiter Manual Override Modal (.evaluator style) */}
      {overrideTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="w-full max-w-lg rounded-[2px] border border-zen-line bg-white p-8 space-y-6 shadow-2xl text-zen-ink">
            <div className="flex items-center justify-between pb-4 border-b border-zen-line">
              <div className="space-y-1">
                <span className="text-[11px] uppercase font-display font-bold text-zen-green tracking-wider">
                  Supervision Humaine // Niveau 3
                </span>
                <h3 className="font-display text-lg font-extrabold m-0">
                  Modification Manuelle de l&apos;Évaluation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOverrideTarget(null)}
                className="text-zen-muted hover:text-zen-ink font-display text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-zen-paper rounded-[2px] border border-zen-line text-xs space-y-1">
              <span className="text-[10px] uppercase font-display font-bold text-zen-muted tracking-wider block">
                Critère sélectionné :
              </span>
              <span className="font-display font-bold text-sm text-zen-ink block">
                {overrideTarget.criterionTitle}
              </span>
              <div className="text-xs text-zen-muted">
                Statut actuel IA : <strong>{overrideTarget.status}</strong>
              </div>
            </div>

            <form onSubmit={handleSaveOverride} className="space-y-5 text-xs font-sans">
              <div className="space-y-2">
                <label className="text-xs font-display font-bold text-zen-ink uppercase tracking-wider block">
                  Nouveau statut validé par le recruteur :
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: AssessmentStatus.FOUND, label: "Preuve trouvée" },
                    { val: AssessmentStatus.UNCLEAR, label: "À clarifier" },
                    { val: AssessmentStatus.NOT_FOUND, label: "Non mentionné" },
                  ].map((s) => (
                    <button
                      key={s.val}
                      type="button"
                      onClick={() => setOverrideStatus(s.val)}
                      className={`py-2.5 px-3 text-center rounded-[2px] font-display font-bold text-xs uppercase transition-colors ${
                        overrideStatus === s.val
                          ? "bg-zen-ink text-zen-lime border border-zen-ink"
                          : "bg-white border border-zen-line text-zen-muted hover:border-zen-ink hover:text-zen-ink"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-display font-bold text-zen-ink uppercase tracking-wider block">
                  Justification de la décision humaine (obligatoire) :
                </label>
                <textarea
                  rows={3}
                  required
                  value={overrideNotes}
                  onChange={(e) => setOverrideNotes(e.target.value)}
                  placeholder="Ex : Compétence validée lors de l'échange téléphonique préliminaire..."
                  className="w-full p-3 rounded-[2px] border border-zen-line font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zen-line">
                <button
                  type="button"
                  onClick={() => setOverrideTarget(null)}
                  className="px-5 py-2.5 rounded-[2px] border border-zen-line bg-white text-zen-muted hover:text-zen-ink font-display text-xs uppercase font-bold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingOverride || !overrideNotes.trim()}
                  className="px-6 py-2.5 rounded-[2px] bg-zen-lime text-zen-ink font-display font-extrabold uppercase text-xs hover:bg-zen-lime-dark disabled:opacity-50"
                >
                  {isSubmittingOverride ? "Enregistrement..." : "Valider la modification →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
