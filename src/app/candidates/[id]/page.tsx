import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { interviewService } from "@/server/domain/interview.service";
import { CandidateWorkspace } from "@/components/dossier/candidate-workspace";

export const dynamic = "force-dynamic";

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
        },
      },
      job: {
        include: {
          criteria: {
            orderBy: { createdAt: "asc" },
          },
        },
      },
      assessments: {
        include: {
          criterion: true,
        },
        orderBy: { createdAt: "asc" },
      },
      notes: {
        orderBy: { createdAt: "desc" },
      },
      workflowEvents: {
        where: { workflowType: "APPLICATION_INGESTION" },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!candidate) {
    notFound();
  }

  const document = candidate.documents[0];
  const latestEvent = candidate.workflowEvents[0];
  const interviewQuestions =
    latestEvent?.payload &&
    typeof latestEvent.payload === "object" &&
    "interviewQuestions" in latestEvent.payload
      ? (latestEvent.payload as any).interviewQuestions
      : [];

  const interviews = await interviewService.getCandidateInterviews(candidate.id);

  const payload = {
    id: candidate.id,
    fullName: candidate.fullName,
    email: candidate.email,
    phone: candidate.phone,
    location: candidate.location,
    pipelineStatus: candidate.pipelineStatus,
    hiringDecision: candidate.hiringDecision,
    isDuplicate: candidate.isDuplicate,
    duplicateOfId: candidate.duplicateOfId,
    factualSummary: candidate.factualSummary,
    retentionExpiresAt: candidate.retentionExpiresAt.toISOString(),
    createdAt: candidate.createdAt.toISOString(),
    duplicateOf: candidate.duplicateOf,
    job: candidate.job
      ? {
          id: candidate.job.id,
          title: candidate.job.title,
          department: candidate.job.department,
          location: candidate.job.location,
          criteriaCount: candidate.job.criteria.length,
        }
      : null,
    document: document
      ? {
          id: document.id,
          fileName: document.fileName,
          mimeType: document.mimeType,
          fileSize: document.fileSize,
          parsingStatus: document.parsingStatus,
          downloadUrl: `/api/documents/${document.fileKey}`,
        }
      : null,
    facts: candidate.facts.map((f) => ({
      id: f.id,
      factType: f.factType,
      title: f.title,
      organization: f.organization,
      startDate: f.startDate,
      endDate: f.endDate,
      description: f.description,
      sourceEvidence: f.sourceEvidence,
    })),
    assessments: candidate.assessments.map((a) => ({
      id: a.id,
      criterionId: a.criterionId,
      criterionTitle: a.criterion.title,
      criterionCategory: a.criterion.category,
      criterionImportance: a.criterion.importance,
      status: a.status,
      explanation: a.reasoning,
      evidenceQuotes: a.evidenceQuote ? a.evidenceQuote.split("\n\n").filter(Boolean) : [],
      isHumanOverridden: a.isHumanOverridden,
      humanOverrideNotes: a.humanOverrideNotes,
      updatedAt: a.updatedAt.toISOString(),
    })),
    notes: candidate.notes.map((n) => ({
      id: n.id,
      authorName: n.authorName,
      content: n.content,
      createdAt: n.createdAt.toISOString(),
    })),
    interviews,
    interviewQuestions,
  };

  return <CandidateWorkspace candidate={payload} />;
}
