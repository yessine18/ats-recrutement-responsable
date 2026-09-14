import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PipelineStatus, HiringDecision } from "@prisma/client";
import { z } from "zod";

const updateCandidateStatusSchema = z.object({
  pipelineStatus: z.nativeEnum(PipelineStatus).optional(),
  hiringDecision: z.nativeEnum(HiringDecision).optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const candidate = await prisma.candidate.findUnique({
      where: { id: params.id },
      include: {
        documents: {
          orderBy: { createdAt: "desc" },
        },
        facts: {
          orderBy: { createdAt: "asc" },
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
      },
    });

    if (!candidate) {
      return NextResponse.json(
        { error: "Candidat introuvable." },
        { status: 404 }
      );
    }

    const doc = candidate.documents[0];

    return NextResponse.json({
      success: true,
      data: {
        id: candidate.id,
        jobId: candidate.jobId,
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
        updatedAt: candidate.updatedAt.toISOString(),
        job: candidate.job
          ? {
              id: candidate.job.id,
              title: candidate.job.title,
              department: candidate.job.department,
              location: candidate.job.location,
              status: candidate.job.status,
              criteriaCount: candidate.job.criteria.length,
            }
          : null,
        document: doc
          ? {
              id: doc.id,
              fileName: doc.fileName,
              mimeType: doc.mimeType,
              fileSize: doc.fileSize,
              parsingStatus: doc.parsingStatus,
              parsingError: doc.parsingError,
              downloadUrl: `/api/documents/${doc.fileKey}`,
              createdAt: doc.createdAt.toISOString(),
            }
          : null,
        facts: candidate.facts.map((f) => ({
          id: f.id,
          candidateId: f.candidateId,
          factType: f.factType,
          title: f.title,
          organization: f.organization,
          startDate: f.startDate,
          endDate: f.endDate,
          description: f.description,
          sourceEvidence: f.sourceEvidence,
          isVerifiedByHuman: f.isVerifiedByHuman,
          createdAt: f.createdAt.toISOString(),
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
      },
    });
  } catch (err: any) {
    console.error("[API Error GET /api/candidates/:id]:", err);
    return NextResponse.json(
      { error: "Erreur lors de la récupération du dossier candidat." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const parsed = updateCandidateStatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Données de statut invalides.", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const updated = await prisma.candidate.update({
      where: { id: params.id },
      data: {
        ...(parsed.data.pipelineStatus && { pipelineStatus: parsed.data.pipelineStatus }),
        ...(parsed.data.hiringDecision && { hiringDecision: parsed.data.hiringDecision }),
      },
      select: {
        id: true,
        pipelineStatus: true,
        hiringDecision: true,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error(`[API Error PATCH /api/candidates/${params.id}]:`, err);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la mise à jour du statut candidat." },
      { status: 500 }
    );
  }
}
