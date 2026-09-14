"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  GraduationCap,
  Sparkles,
  FileText,
  AlertTriangle,
  Download,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Languages,
  Award,
  ShieldCheck,
  FolderGit2,
  CheckCircle2,
  ExternalLink,
  Clock,
  UserCheck,
  MessageSquare,
  Layers,
  ArrowRight,
} from "lucide-react";
import { PipelineStatusBadge, ParsingStatusBadge, DuplicateAlertBadge } from "@/components/ui/status-badge";
import { SourceEvidencePill } from "@/components/dossier/source-evidence-pill";
import { SkillChip } from "@/components/dossier/skill-chip";
import { AssessmentTab, CriterionAssessmentItem, JobSimple } from "@/components/dossier/assessment-tab";
import { RecruiterNotes, CandidateNoteItem } from "@/components/dossier/recruiter-notes";
import { PipelineStatus, HiringDecision } from "@prisma/client";
import { InterviewQuestionItem } from "@/types/assessment";

export interface CandidateWorkspaceProps {
  candidate: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    location: string | null;
    pipelineStatus: PipelineStatus;
    hiringDecision: HiringDecision;
    isDuplicate: boolean;
    duplicateOfId: string | null;
    factualSummary: string | null;
    retentionExpiresAt: string;
    createdAt: string;
    duplicateOf?: {
      id: string;
      fullName: string;
    } | null;
    job: JobSimple | null;
    document: {
      id: string;
      fileName: string;
      mimeType: string;
      fileSize: number;
      parsingStatus: string;
      downloadUrl: string;
    } | null;
    facts: {
      id: string;
      factType: string;
      title: string;
      organization?: string | null;
      startDate?: string | null;
      endDate?: string | null;
      description?: string | null;
      sourceEvidence: string;
    }[];
    assessments: CriterionAssessmentItem[];
    interviewQuestions?: InterviewQuestionItem[];
    notes: CandidateNoteItem[];
  };
}

export function CandidateWorkspace({ candidate: initialCandidate }: CandidateWorkspaceProps) {
  const [candidate, setCandidate] = useState(initialCandidate);
  const [activeTab, setActiveTab] = useState<"facts" | "assessment" | "notes">("facts");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const document = candidate.document;
  const experiences = candidate.facts.filter((f) => f.factType === "EXPERIENCE");
  const education = candidate.facts.filter((f) => f.factType === "EDUCATION");
  const skills = candidate.facts.filter((f) => f.factType === "SKILL");
  const certifications = candidate.facts.filter((f) => f.factType === "CERTIFICATION");
  const languages = candidate.facts.filter((f) => f.factType === "LANGUAGE");
  const projects = candidate.facts.filter((f) => f.factType === "PROJECT");

  // Group skills by category
  const skillsByCategory = skills.reduce((acc, skill) => {
    const category = skill.organization || "Compétences Générales";
    if (!acc[category]) acc[category] = [];
    acc[category].push(skill);
    return acc;
  }, {} as Record<string, typeof skills>);

  const initials =
    candidate.fullName
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "CD";

  const handleUpdateStatus = async (pipelineStatus?: PipelineStatus, hiringDecision?: HiringDecision) => {
    setIsUpdatingStatus(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(pipelineStatus && { pipelineStatus }),
          ...(hiringDecision && { hiringDecision }),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setCandidate((prev) => ({
          ...prev,
          ...(pipelineStatus && { pipelineStatus }),
          ...(hiringDecision && { hiringDecision }),
        }));
      }
    } catch {
      alert("Erreur lors de la mise à jour du statut.");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Duplicate Warning Banner */}
      {candidate.isDuplicate && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 shadow-xs flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold text-amber-900">Doublon potentiel détecté dans la base :</span>
            <p className="text-amber-800 leading-relaxed">
              Un candidat avec les mêmes coordonnées (email ou numéro de téléphone) existe déjà. Le système n&apos;écrase et ne fusionne jamais automatiquement les dossiers.
            </p>
            {candidate.duplicateOf && (
              <div className="pt-1">
                <Link
                  href={`/candidates/${candidate.duplicateOf.id}`}
                  className="font-semibold text-amber-900 underline hover:text-amber-950 inline-flex items-center gap-1"
                >
                  <span>Consulter le profil correspondant ({candidate.duplicateOf.fullName})</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Candidate Profile Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white font-bold text-lg shrink-0 shadow-xs">
              {initials}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">{candidate.fullName}</h1>
                <PipelineStatusBadge status={candidate.pipelineStatus} size="md" />
                {candidate.isDuplicate && <DuplicateAlertBadge size="md" />}
              </div>

              {/* Contact Metadata Bar */}
              <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-500 pt-0.5">
                {candidate.email && (
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    <span>{candidate.email}</span>
                  </div>
                )}
                {candidate.phone && (
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span>{candidate.phone}</span>
                  </div>
                )}
                {candidate.location && (
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{candidate.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <span>Reçu le {new Date(candidate.createdAt).toLocaleDateString("fr-FR")}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              <span>{candidate.facts.length} faits vérifiés</span>
            </span>
          </div>
        </div>

        {/* Responsible AI Trust Banner */}
        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs text-slate-600 flex items-start gap-3">
          <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
          <div className="space-y-0.5">
            <span className="font-semibold text-slate-800">
              Gouvernance IA Responsable & Extraction Factual-First
            </span>
            <p className="text-[11px] leading-relaxed text-slate-600">
              Extraction et analyse par <strong>Google Gemini 3.5 Flash Lite</strong>. Aucun score, pourcentage de compatibilité ou classement algorithmique n&apos;est produit. Les décisions de sélection restent sous l&apos;entière responsabilité du recruteur.
            </p>
          </div>
        </div>
      </div>

      {/* Main Workspace Tabs Header */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-px">
        <button
          type="button"
          onClick={() => setActiveTab("facts")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
            activeTab === "facts"
              ? "border-slate-900 text-slate-900 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50"
          }`}
        >
          <FileText className="h-4 w-4" />
          Dossier & Faits CV ({candidate.facts.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("assessment")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
            activeTab === "assessment"
              ? "border-slate-900 text-slate-900 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50"
          }`}
        >
          <Layers className="h-4 w-4 text-indigo-600" />
          Évaluation des Critères
          {candidate.assessments.length > 0 && (
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
              {candidate.assessments.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("notes")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
            activeTab === "notes"
              ? "border-slate-900 text-slate-900 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50"
          }`}
        >
          <MessageSquare className="h-4 w-4 text-slate-500" />
          Notes Recruteur ({candidate.notes.length})
        </button>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Active Tab Content (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* TAB 1: CV Facts */}
          {activeTab === "facts" && (
            <div className="space-y-6 animate-fadeIn">
              {/* Work Experience Section */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-slate-700" />
                    <h2 className="text-sm font-semibold text-slate-900">Expérience Professionnelle</h2>
                  </div>
                  <span className="text-xs font-medium text-slate-400">
                    {experiences.length} poste{experiences.length > 1 ? "s" : ""}
                  </span>
                </div>

                <div className="space-y-6 pt-1">
                  {experiences.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">
                      Aucune expérience professionnelle textuellement formulée trouvée dans le CV.
                    </p>
                  ) : (
                    experiences.map((exp) => (
                      <div key={exp.id} className="relative pl-6 border-l-2 border-slate-200 space-y-2 pb-2 last:pb-0">
                        <div className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-slate-900 ring-4 ring-white" />
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                          <h3 className="text-sm font-bold text-slate-900">{exp.title}</h3>
                          {(exp.startDate || exp.endDate) && (
                            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                              {exp.startDate || ""} {exp.endDate ? `— ${exp.endDate}` : ""}
                            </span>
                          )}
                        </div>

                        {exp.organization && (
                          <div className="text-xs font-semibold text-slate-700">{exp.organization}</div>
                        )}

                        {exp.description && (
                          <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line pt-0.5">
                            {exp.description}
                          </p>
                        )}

                        <SourceEvidencePill evidence={exp.sourceEvidence} />
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Education Section */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-slate-700" />
                    <h2 className="text-sm font-semibold text-slate-900">Formation & Diplômes</h2>
                  </div>
                  <span className="text-xs font-medium text-slate-400">
                    {education.length} formation{education.length > 1 ? "s" : ""}
                  </span>
                </div>

                <div className="space-y-4 pt-1">
                  {education.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">
                      Aucune formation textuellement identifiée dans le CV.
                    </p>
                  ) : (
                    education.map((edu) => (
                      <div key={edu.id} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                          <h3 className="text-sm font-bold text-slate-900">{edu.title}</h3>
                          {(edu.startDate || edu.endDate) && (
                            <span className="text-xs font-medium text-slate-500">
                              {edu.startDate || ""} {edu.endDate ? `— ${edu.endDate}` : ""}
                            </span>
                          )}
                        </div>
                        {edu.organization && (
                          <div className="text-xs font-semibold text-slate-600">{edu.organization}</div>
                        )}
                        {edu.description && (
                          <p className="text-xs text-slate-600 leading-relaxed">{edu.description}</p>
                        )}
                        <SourceEvidencePill evidence={edu.sourceEvidence} />
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Technical Skills Section */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-slate-700" />
                    <h2 className="text-sm font-semibold text-slate-900">Compétences Techniques Déclarées</h2>
                  </div>
                  <span className="text-xs font-medium text-slate-400">
                    {skills.length} compétence{skills.length > 1 ? "s" : ""}
                  </span>
                </div>

                <div className="space-y-5 pt-1">
                  {skills.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">
                      Aucune compétence technique identifiée dans le CV.
                    </p>
                  ) : (
                    Object.entries(skillsByCategory).map(([category, items]) => (
                      <div key={category} className="space-y-2">
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          {category}
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {items.map((skill) => (
                            <SkillChip key={skill.id} name={skill.title} evidence={skill.sourceEvidence} />
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Languages & Certifications */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <Languages className="h-4 w-4 text-slate-700" />
                    <h2 className="text-sm font-semibold text-slate-900">Langues</h2>
                  </div>
                  <div className="space-y-3 pt-1">
                    {languages.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">Aucune langue déclarée dans le CV.</p>
                    ) : (
                      languages.map((lang) => (
                        <div key={lang.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
                          <span className="font-semibold text-slate-800">{lang.title}</span>
                          <span className="text-slate-500 font-medium">
                            {lang.description || "Niveau non précisé"}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <Award className="h-4 w-4 text-slate-700" />
                    <h2 className="text-sm font-semibold text-slate-900">Certifications</h2>
                  </div>
                  <div className="space-y-3 pt-1">
                    {certifications.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">Aucune certification déclarée.</p>
                    ) : (
                      certifications.map((cert) => (
                        <div key={cert.id} className="text-xs py-1.5 border-b border-slate-100 last:border-0">
                          <div className="font-semibold text-slate-800">{cert.title}</div>
                          {cert.organization && <div className="text-[11px] text-slate-500">{cert.organization}</div>}
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>

              {/* Projects Notice */}
              {projects.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <FolderGit2 className="h-4 w-4 text-slate-700" />
                    <h2 className="text-sm font-semibold text-slate-900">Projets & Réalisations</h2>
                  </div>
                  <div className="space-y-4">
                    {projects.map((proj) => (
                      <div key={proj.id} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-1.5">
                        <h4 className="text-sm font-bold text-slate-900">{proj.title}</h4>
                        {proj.description && <p className="text-xs text-slate-600">{proj.description}</p>}
                        <SourceEvidencePill evidence={proj.sourceEvidence} />
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* TAB 2: Criteria Assessment */}
          {activeTab === "assessment" && (
            <AssessmentTab
              candidateId={candidate.id}
              candidateName={candidate.fullName}
              assignedJob={candidate.job}
              initialAssessments={candidate.assessments}
              initialInterviewQuestions={candidate.interviewQuestions}
              factualSummary={candidate.factualSummary}
            />
          )}

          {/* TAB 3: Recruiter Notes */}
          {activeTab === "notes" && (
            <RecruiterNotes candidateId={candidate.id} initialNotes={candidate.notes} />
          )}
        </div>

        {/* Right Column: Metadata & Controls Sidebar (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Assigned Job Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-indigo-600" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Offre d&apos;Emploi Associée
                </h3>
              </div>
            </div>

            {candidate.job ? (
              <div className="space-y-2">
                <Link
                  href={`/jobs/${candidate.job.id}`}
                  className="font-semibold text-sm text-slate-900 hover:text-indigo-600 transition-colors flex items-center justify-between group"
                >
                  <span className="truncate">{candidate.job.title}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                </Link>
                <div className="text-xs text-slate-500">
                  {candidate.job.department} • {candidate.job.location}
                </div>
                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("assessment")}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    Voir l&apos;évaluation des critères
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-slate-500">
                <p>Aucun poste actuellement rattaché à ce candidat.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab("assessment")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Rattacher une offre
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* Human Recruiter Decision & Pipeline Control (Tier 4) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-slate-700" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Décision Recruteur
                </h3>
              </div>
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                Tier 4 — 100% Humain
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Étape du pipeline
                </label>
                <select
                  value={candidate.pipelineStatus}
                  onChange={(e) => handleUpdateStatus(e.target.value as PipelineStatus)}
                  disabled={isUpdatingStatus}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  <option value={PipelineStatus.NEW}>Nouveau (Ingestion)</option>
                  <option value={PipelineStatus.TO_REVIEW}>À analyser</option>
                  <option value={PipelineStatus.INTERVIEW}>Entretien</option>
                  <option value={PipelineStatus.DECISION}>Décision finale</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Décision d&apos;embauche finale
                </label>
                <select
                  value={candidate.hiringDecision}
                  onChange={(e) => handleUpdateStatus(undefined, e.target.value as HiringDecision)}
                  disabled={isUpdatingStatus}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  <option value={HiringDecision.PENDING}>En attente d&apos;évaluation</option>
                  <option value={HiringDecision.OFFER_EXTENDED}>Offre transmise</option>
                  <option value={HiringDecision.HIRED}>Candidat embauché</option>
                  <option value={HiringDecision.REJECTED}>Candidature non retenue</option>
                  <option value={HiringDecision.WITHDRAWN}>Candidature retirée</option>
                </select>
              </div>
            </div>

            <div className="text-[10px] text-slate-400 italic pt-1 border-t border-slate-100 text-center">
              L&apos;IA ne peut jamais rejeter ou accepter un candidat automatiquement.
            </div>
          </div>

          {/* Original Document Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <FileText className="h-4 w-4 text-slate-700" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Document Source (CV)
              </h3>
            </div>

            {document ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-slate-900 truncate" title={document.fileName}>
                        {document.fileName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {(document.fileSize / 1024).toFixed(1)} Ko • {document.mimeType.split("/").pop()?.toUpperCase()}
                      </div>
                    </div>
                    <ParsingStatusBadge status={document.parsingStatus} size="sm" />
                  </div>

                  <a
                    href={document.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-slate-800 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Télécharger le CV</span>
                  </a>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Aucun document rattaché.</p>
            )}
          </div>

          {/* GDPR & Retention Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <ShieldCheck className="h-4 w-4 text-slate-700" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Conformité & RGPD
              </h3>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Consentement :</span>
                <span className="font-medium text-slate-800">Directement fourni</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Durée légale :</span>
                <span className="font-medium text-slate-800">24 mois (730 j)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Expiration :</span>
                <span className="font-medium text-slate-800">
                  {new Date(candidate.retentionExpiresAt).toLocaleDateString("fr-FR")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
