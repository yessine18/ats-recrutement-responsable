import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCandidateIngestionService } from "@/server/domain/candidate-ingestion.service";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("cvFile") as File | null;
    const jobId = formData.get("jobId") as string | null;

    if (!file) {
      return NextResponse.json(
        { error: "Fichier CV requis. Veuillez sélectionner un document PDF ou DOCX." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    const service = getCandidateIngestionService();
    const result = await service.ingestCandidate({
      fileBuffer,
      fileName: file.name,
      mimeType: file.type || "application/pdf",
      fileSize: file.size,
      jobId: jobId || undefined,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Échec de l'ingestion du candidat." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        candidateId: result.candidateId,
        candidate: result.candidate,
        isDuplicate: result.isDuplicate,
        warning: result.warning,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("[API Error /api/candidates]:", err);
    return NextResponse.json(
      { error: "Une erreur interne est survenue lors du traitement du CV." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const candidates = await prisma.candidate.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            department: true,
          },
        },
        documents: {
          select: {
            id: true,
            fileName: true,
            parsingStatus: true,
            fileKey: true,
          },
        },
        _count: {
          select: {
            facts: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: candidates.map((c) => ({
        id: c.id,
        jobId: c.job?.id || c.jobId || null,
        jobTitle: c.job?.title || null,
        jobDepartment: c.job?.department || null,
        fullName: c.fullName,
        email: c.email,
        phone: c.phone,
        location: c.location,
        pipelineStatus: c.pipelineStatus,
        isDuplicate: c.isDuplicate,
        duplicateOfId: c.duplicateOfId,
        factCount: c._count.facts,
        document: c.documents[0]
          ? {
              fileName: c.documents[0].fileName,
              parsingStatus: c.documents[0].parsingStatus,
              downloadUrl: `/api/documents/${c.documents[0].fileKey}`,
            }
          : null,
        createdAt: c.createdAt.toISOString(),
      })),
    });
  } catch (err: any) {
    console.error("[API Error GET /api/candidates]:", err);
    return NextResponse.json(
      { error: "Impossible de récupérer la liste des candidats." },
      { status: 500 }
    );
  }
}
