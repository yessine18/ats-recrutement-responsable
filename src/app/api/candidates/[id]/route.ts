import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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
