import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  ArrowLeft,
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
  FileCheck2,
  ExternalLink,
  Clock,
  UserCheck,
} from "lucide-react";
import { PipelineStatusBadge, ParsingStatusBadge, DuplicateAlertBadge } from "@/components/ui/status-badge";
import { SourceEvidencePill } from "@/components/dossier/source-evidence-pill";
import { SkillChip } from "@/components/dossier/skill-chip";

interface DossierPageProps {
  params: {
    id: string;
  };
}

export default async function CandidateDossierPage({ params }: DossierPageProps) {
  const candidate = await prisma.candidate.findUnique({
    where: { id: params.id },
    include: {
      documents: {
        orderBy: { createdAt: "desc" },
      },
      facts: {
        orderBy: { createdAt: "asc" },
      },
      duplicateOf: {
        select: {
          id: true,
          fullName: true,
          email: true,
          createdAt: true,
        },
      },
    },
  });

  if (!candidate) {
    notFound();
  }

  const document = candidate.documents[0];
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

  const initials = candidate.fullName
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "CD";

  return (
    <div className="space-y-6 pb-16 animate-fadeIn">
      {/* Top Back Navigation Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/candidates"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Retour à la liste des candidats</span>
        </Link>

        {document && (
          <a
            href={`/api/documents/${document.fileKey}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Télécharger le CV original ({document.fileName})</span>
          </a>
        )}
      </div>

      {/* Duplicate Warning Banner */}
      {candidate.isDuplicate && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 shadow-xs flex items-start gap-3 animate-fadeIn">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold text-amber-900">
              Doublon potentiel détecté dans la base :
            </span>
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
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {candidate.fullName}
                </h1>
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

        {/* Responsible AI Trust & Governance Notice */}
        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs text-slate-600 flex items-start gap-3">
          <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
          <div className="space-y-0.5">
            <span className="font-semibold text-slate-800">
              Gouvernance IA Responsable & Extraction Factual-First
            </span>
            <p className="text-[11px] leading-relaxed text-slate-600">
              Les compétences et antécédents présentés ci-dessous sont extraits strictement des déclarations textuelles du CV par <strong>Google Gemini 3.5 Flash Lite</strong>. Aucun score, pourcentage de compatibilité ou classement algorithmique n&apos;est produit. Les décisions de sélection restent sous l&apos;entière responsabilité du recruteur.
            </p>
          </div>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Facts Dossier (8 cols on desktop) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Work Experience Section */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Expérience Professionnelle
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-400">
                {experiences.length} poste{experiences.length > 1 ? "s" : ""} extrait{experiences.length > 1 ? "s" : ""}
              </span>
            </div>

            <div className="space-y-6 pt-1">
              {experiences.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  Aucune expérience professionnelle textuellement formulée trouvée dans le CV.
                </p>
              ) : (
                experiences.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="relative pl-6 border-l-2 border-slate-200 space-y-2 pb-2 last:pb-0"
                  >
                    <div className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-slate-900 ring-4 ring-white" />

                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                      <h3 className="text-sm font-bold text-slate-900">
                        {exp.title}
                      </h3>
                      {(exp.startDate || exp.endDate) && (
                        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                          {exp.startDate || ""} {exp.endDate ? `— ${exp.endDate}` : ""}
                        </span>
                      )}
                    </div>

                    {exp.organization && (
                      <div className="text-xs font-semibold text-slate-700">
                        {exp.organization}
                      </div>
                    )}

                    {exp.description && (
                      <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line pt-0.5">
                        {exp.description}
                      </p>
                    )}

                    {/* Verbatim Source Proof */}
                    <SourceEvidencePill evidence={exp.sourceEvidence} />
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Education Section */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Formation & Diplômes
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-400">
                {education.length} formation{education.length > 1 ? "s" : ""}
              </span>
            </div>

            <div className="space-y-4 pt-1">
              {education.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  Aucun diplôme ou formation explicite trouvée dans le CV.
                </p>
              ) : (
                education.map((edu) => (
                  <div
                    key={edu.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/40 p-4 space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                      <h3 className="text-sm font-bold text-slate-900">
                        {edu.title}
                      </h3>
                      {edu.endDate && (
                        <span className="text-xs font-medium text-slate-500">
                          {edu.endDate}
                        </span>
                      )}
                    </div>

                    {edu.organization && (
                      <div className="text-xs font-semibold text-slate-700">
                        {edu.organization}
                      </div>
                    )}

                    {edu.description && (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {edu.description}
                      </p>
                    )}

                    <SourceEvidencePill evidence={edu.sourceEvidence} />
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Skills Section */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Compétences Techniques & Outils
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-400">
                {skills.length} compétence{skills.length > 1 ? "s" : ""} répertoriée{skills.length > 1 ? "s" : ""}
              </span>
            </div>

            <div className="space-y-4 pt-1">
              {Object.keys(skillsByCategory).length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  Aucune compétence explicitement extraite.
                </p>
              ) : (
                Object.entries(skillsByCategory).map(([category, items]) => (
                  <div key={category} className="space-y-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {category}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {items.map((skill) => (
                        <SkillChip
                          key={skill.id}
                          name={skill.title}
                          category={category}
                          evidence={skill.sourceEvidence}
                        />
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Languages & Certifications Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Languages Section */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Languages className="h-4 w-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">Langues</h2>
              </div>
              <div className="pt-1">
                {languages.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">
                    Aucune langue mentionnée dans le document.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {languages.map((lang) => (
                      <span
                        key={lang.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800"
                      >
                        <span>{lang.title}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Certifications Section */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Award className="h-4 w-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">Certifications</h2>
              </div>
              <div className="pt-1 space-y-2">
                {certifications.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">
                    Aucune certification spécifique trouvée.
                  </p>
                ) : (
                  certifications.map((cert) => (
                    <div
                      key={cert.id}
                      className="rounded-lg border border-slate-100 bg-slate-50/50 p-2.5 text-xs space-y-0.5"
                    >
                      <div className="font-semibold text-slate-900">{cert.title}</div>
                      {cert.organization && (
                        <div className="text-slate-500 text-[11px]">{cert.organization}</div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Projects Section (Graceful absence / notice) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <FolderGit2 className="h-4 w-4 text-slate-700" />
              <h2 className="text-sm font-semibold text-slate-900">Projets Clés</h2>
            </div>
            {projects.length > 0 ? (
              <div className="space-y-3 pt-1">
                {projects.map((p) => (
                  <div key={p.id} className="rounded-lg border border-slate-100 p-3 bg-slate-50/40">
                    <div className="font-bold text-xs text-slate-900">{p.title}</div>
                    {p.description && <p className="text-xs text-slate-600 mt-1">{p.description}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic pt-1 leading-relaxed">
                Les projets et réalisations techniques sont décrits directement au sein des expériences professionnelles ci-dessus.
              </p>
            )}
          </section>
        </div>

        {/* Right Column: Metadata, Pipeline & Document (4 cols on desktop) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Document Source Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <FileText className="h-4 w-4 text-slate-700" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Document CV Source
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
                    href={`/api/documents/${document.fileKey}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-slate-800 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Télécharger le document original</span>
                  </a>
                </div>

                <div className="text-[11px] text-slate-500 space-y-1 pt-1">
                  <div className="flex items-center justify-between">
                    <span>Indexation :</span>
                    <span className="font-medium text-slate-700">Texte brut indexé</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Moteur IA :</span>
                    <span className="font-medium text-slate-700">Gemini 3.5 Flash Lite</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Aucun document rattaché.</p>
            )}
          </div>

          {/* Recruitment Pipeline Progress Tracker */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <UserCheck className="h-4 w-4 text-slate-700" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Progression Recrutement
              </h3>
            </div>

            {/* Visual Step Tracker */}
            <div className="space-y-2.5">
              {[
                { key: "NEW", label: "Nouveau (Ingestion)", desc: "Dossier créé & faits extraits" },
                { key: "TO_REVIEW", label: "À analyser", desc: "Évaluation des faits par le recruteur" },
                { key: "INTERVIEW", label: "Entretien", desc: "Entretiens techniques & RH" },
                { key: "DECISION", label: "Décision d'embauche", desc: "Offre ou clôture humaine" },
              ].map((step, idx) => {
                const isCurrent = candidate.pipelineStatus === step.key;
                const stages = ["NEW", "TO_REVIEW", "INTERVIEW", "DECISION"];
                const isPast = stages.indexOf(candidate.pipelineStatus) > idx;

                return (
                  <div
                    key={step.key}
                    className={`rounded-xl p-2.5 border transition-all ${
                      isCurrent
                        ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                        : isPast
                        ? "border-slate-200 bg-slate-50/80 text-slate-700"
                        : "border-slate-100 bg-white text-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{step.label}</span>
                      {isCurrent ? (
                        <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-bold">Actuel</span>
                      ) : isPast ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-slate-300" />
                      )}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        isCurrent ? "text-slate-300" : isPast ? "text-slate-500" : "text-slate-400"
                      }`}
                    >
                      {step.desc}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-[10px] text-slate-500 italic pt-1 border-t border-slate-100 text-center">
              L&apos;avancement du statut est 100% contrôlé par le recruteur.
            </div>
          </div>

          {/* GDPR Compliance & Retention Card */}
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

            <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
              Les données personnelles sont chiffrées au repos et purgées à échéance.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
