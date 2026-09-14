"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  CheckCircle,
  HelpCircle,
  MinusCircle,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ShieldCheck,
  AlertCircle,
  Briefcase,
  Layers,
  Edit3,
  ExternalLink,
  MessageCircleQuestion,
} from "lucide-react";
import { AssessmentStatus } from "@prisma/client";
import { InterviewQuestionItem } from "@/types/assessment";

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
  candidateName: string;
  assignedJob: JobSimple | null;
  initialAssessments: CriterionAssessmentItem[];
  initialInterviewQuestions?: InterviewQuestionItem[];
  factualSummary?: string | null;
}

export function AssessmentTab({
  candidateId,
  assignedJob,
  initialAssessments,
  initialInterviewQuestions,
  factualSummary,
}: AssessmentTabProps) {
  const [assessments, setAssessments] = useState<CriterionAssessmentItem[]>(initialAssessments);
  const [availableJobs, setAvailableJobs] = useState<JobSimple[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>(assignedJob?.id || "");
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
        // Ignore background load error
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
      // Auto-trigger assessment after assignment if no assessments yet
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
      setAssessments(result.assessments || []);
      if (result.interviewQuestions && result.interviewQuestions.length > 0) {
        setInterviewQuestions(result.interviewQuestions);
      }
      if (result.assessments && result.assessments.length > 0) {
        setExpandedId(result.assessments[0].id);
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
        throw new Error(data.error || "Impossible de sauvegarder la modification manuelle.");
      }

      setAssessments((prev) =>
        prev.map((a) =>
          a.id === overrideTarget.id
            ? {
                ...a,
                status: overrideStatus,
                isHumanOverridden: true,
                humanOverrideNotes: overrideNotes.trim(),
              }
            : a
        )
      );

      setOverrideTarget(null);
      setOverrideNotes("");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmittingOverride(false);
    }
  };

  // Coverage calculations
  const foundCount = assessments.filter((a) => a.status === "FOUND").length;
  const unclearCount = assessments.filter((a) => a.status === "UNCLEAR").length;
  const notFoundCount = assessments.filter((a) => a.status === "NOT_FOUND").length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Job Association & Action Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Offre d&apos;Emploi Ciblée</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Associez le candidat à un poste pour comparer ses compétences déclarées face aux critères exigés.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={selectedJobId}
              onChange={(e) => handleAssignJob(e.target.value)}
              disabled={isAssigning || isAssessing}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="">Sélectionner une offre d&apos;emploi...</option>
              {availableJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} ({j.department}) — {j.criteriaCount} critères
                </option>
              ))}
            </select>

            {selectedJobId && (
              <button
                type="button"
                onClick={() => handleRunAssessment()}
                disabled={isAssessing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50 transition-colors shrink-0"
              >
                {isAssessing ? (
                  <>
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-white/20 border-t-white animate-spin"></span>
                    Analyse factuelle en cours...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
                    {assessments.length > 0 ? "Réévaluer les critères" : "Lancer l'évaluation"}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {assessmentError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            {assessmentError}
          </div>
        )}

        {isAssessing && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs text-indigo-900 flex items-center gap-3">
            <span className="h-4 w-4 rounded-full border-2 border-indigo-600/30 border-t-indigo-600 animate-spin shrink-0"></span>
            <div>
              <span className="font-semibold">Moteur d&apos;évaluation Gemini 3.5 Flash Lite :</span> Comparaison stricte des faits extraits du CV aux critères du poste en cours. Aucune inférence de caractéristiques sensibles, zéro notation globale.
            </div>
          </div>
        )}
      </div>

      {/* Coverage Summary (Zero Scoring, Zero Fit Percentage) */}
      {assessments.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Couverture Documentaire des Critères ({assessments.length} critères)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribution objective des preuves documentaires identifiées dans le CV.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
              Zéro score d&apos;élimination
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Found */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                  Preuves Trouvées
                </span>
                <span className="text-lg font-bold text-emerald-900">{foundCount}</span>
              </div>
              <p className="text-[11px] text-emerald-700/80 mt-1">
                Mention documentaire explicite et vérifiée dans le CV.
              </p>
            </div>

            {/* Unclear */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                  <HelpCircle className="h-4 w-4 text-amber-600" />
                  À Clarifier (Flou)
                </span>
                <span className="text-lg font-bold text-amber-900">{unclearCount}</span>
              </div>
              <p className="text-[11px] text-amber-700/80 mt-1">
                Mention partielle ou ambiguë, à approfondir lors de l&apos;entretien.
              </p>
            </div>

            {/* Not Found */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <MinusCircle className="h-4 w-4 text-slate-500" />
                  Non Mentionné
                </span>
                <span className="text-lg font-bold text-slate-900">{notFoundCount}</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Aucune mention dans le CV. N&apos;indique pas une inaptitude.
              </p>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 bg-slate-50 rounded-lg p-3 border border-slate-200/80">
            💡 <strong>Principe de Recrutement Responsable :</strong> Une compétence « Non mentionnée » signifie uniquement que le document soumis ne l&apos;explicite pas. Elle ne doit jamais être interprétée comme un défaut de qualification sans échange en entretien.
          </div>
        </div>
      )}

      {/* Criteria Assessment Cards List */}
      {assessments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-sm space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Layers className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            {selectedJobId ? "Évaluation des critères en attente" : "Aucun poste associé"}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {selectedJobId
              ? "Cliquez sur « Lancer l'évaluation » pour comparer les faits du CV aux critères du poste."
              : "Associez ce candidat à une offre d'emploi ci-dessus pour activer l'analyse des compétences."}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Détail des Critères Évalués</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cliquez sur un critère pour inspecter les citations textuelles extraites et les explications.
              </p>
            </div>
            <span className="text-xs text-slate-400 font-mono">Tier 2 — Analyse IA</span>
          </div>

          <div className="space-y-3">
            {assessments.map((a) => {
              const isExpanded = expandedId === a.id;
              const isFound = a.status === "FOUND";
              const isUnclear = a.status === "UNCLEAR";

              return (
                <div
                  key={a.id}
                  className={`rounded-xl border transition-all ${
                    isExpanded
                      ? "border-slate-300 bg-slate-50/40 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  {/* Collapsed Header Bar */}
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : a.id)}
                    className="flex items-center justify-between p-4 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {a.criterionTitle}
                          </span>
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            {a.criterionCategory}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                              a.criterionImportance === "REQUIRED"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {a.criterionImportance === "REQUIRED" ? "Requis" : "Préféré"}
                          </span>
                          {a.isHumanOverridden && (
                            <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-200">
                              Modifié par recruteur
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 ml-4">
                      {isFound && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                          <CheckCircle className="h-3.5 w-3.5" />
                          Preuve trouvée
                        </span>
                      )}
                      {isUnclear && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
                          <HelpCircle className="h-3.5 w-3.5" />
                          À clarifier
                        </span>
                      )}
                      {a.status === "NOT_FOUND" && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 border border-slate-200">
                          <MinusCircle className="h-3.5 w-3.5" />
                          Non mentionné
                        </span>
                      )}

                      <div className="text-slate-400">
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Content Area */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-slate-100 space-y-4">
                      {/* Explanation */}
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Justification Factuelle
                        </span>
                        <p className="text-xs text-slate-700 mt-1 leading-relaxed">{a.explanation}</p>
                      </div>

                      {/* Evidence Quotes */}
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Preuves Textuelles Extraites du CV ({a.evidenceQuotes.length})
                        </span>
                        {a.evidenceQuotes.length === 0 ? (
                          <p className="text-xs text-slate-400 italic mt-1">
                            Aucun extrait direct correspondant à ce critère dans le document soumis.
                          </p>
                        ) : (
                          <div className="mt-2 space-y-2">
                            {a.evidenceQuotes.map((quote, qIdx) => (
                              <div
                                key={qIdx}
                                className="relative rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800 font-mono leading-relaxed"
                              >
                                <span>« {quote} »</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(quote);
                                    setCopiedEvidenceIdx(`${a.id}-${qIdx}`);
                                    setTimeout(() => setCopiedEvidenceIdx(null), 2000);
                                  }}
                                  className="absolute right-2 top-2 p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                                  title="Copier la citation"
                                >
                                  {copiedEvidenceIdx === `${a.id}-${qIdx}` ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Human Override Log & Trigger */}
                      {a.isHumanOverridden && a.humanOverrideNotes && (
                        <div className="rounded-lg bg-indigo-50/70 border border-indigo-100 p-3 text-xs text-indigo-950 space-y-1">
                          <span className="font-semibold text-indigo-900 flex items-center gap-1.5">
                            <Edit3 className="h-3.5 w-3.5 text-indigo-600" />
                            Avis rectificatif du recruteur :
                          </span>
                          <p className="text-indigo-800 italic">{a.humanOverrideNotes}</p>
                        </div>
                      )}

                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setOverrideTarget(a);
                            setOverrideStatus(a.status);
                            setOverrideNotes(a.humanOverrideNotes || "");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Modifier manuellement le statut
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Grounded Interview Questions Panel */}
      {interviewQuestions.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <MessageCircleQuestion className="h-5 w-5 text-indigo-600" />
                Questions d&apos;Entretien Ciblées ({interviewQuestions.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Questions générées pour approfondir les compétences floues, non mentionnées ou clés lors de l&apos;échange.
              </p>
            </div>
            <span className="text-xs text-slate-400 font-mono">Tier 2 — Suggestions IA</span>
          </div>

          <div className="grid grid-cols-1 gap-3.5">
            {interviewQuestions.map((q, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center rounded-md bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                      Lié au critère : {q.relatedCriterionTitle}
                    </span>
                    <h4 className="text-sm font-semibold text-slate-900 leading-snug">
                      « {q.question} »
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(q.question);
                      setCopiedQuestionIdx(idx);
                      setTimeout(() => setCopiedQuestionIdx(null), 2000);
                    }}
                    className="shrink-0 p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 transition-colors"
                    title="Copier la question"
                  >
                    {copiedQuestionIdx === idx ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-200/60 flex items-center gap-1.5">
                  <span className="font-semibold text-slate-700">Objectif recruteur :</span>
                  <span>{q.rationale}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recruiter Manual Override Modal */}
      {overrideTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Rectification Manuelle du Statut
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Critère : <strong>{overrideTarget.criterionTitle}</strong>
              </p>
            </div>

            <form onSubmit={handleSaveOverride} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nouveau statut documentaire
                </label>
                <select
                  value={overrideStatus}
                  onChange={(e) => setOverrideStatus(e.target.value as AssessmentStatus)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  <option value={AssessmentStatus.FOUND}>Preuve trouvée (FOUND)</option>
                  <option value={AssessmentStatus.UNCLEAR}>À clarifier en entretien (UNCLEAR)</option>
                  <option value={AssessmentStatus.NOT_FOUND}>Non mentionné dans le CV (NOT_FOUND)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Justification obligatoire du recruteur <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Expliquez les raisons factuelles ou l'échange téléphonique motivant cette modification..."
                  value={overrideNotes}
                  onChange={(e) => setOverrideNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setOverrideTarget(null)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingOverride || !overrideNotes.trim()}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  {isSubmittingOverride ? "Enregistrement..." : "Confirmer la rectification"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
