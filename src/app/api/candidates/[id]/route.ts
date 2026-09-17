import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PipelineStatus, HiringDecision } from "@prisma/client";
import { z } from "zod";
import { auditService, AuditAction } from "@/server/domain/audit.service";
import { getStorageService } from "@/server/integrations/storage/storage.service";

import { isValidPipelineTransition } from "@/types/candidate";

const updateCandidateSchema = z.object({
  fullName: z.string().trim().min(2, "Le nom complet est requis (min 2 caractères).").optional(),
  email: z.string().trim().email("Adresse email invalide.").optional(),
  phone: z.string().trim().nullable().optional(),
  location: z.string().trim().nullable().optional(),
  factualSummary: z.string().nullable().optional(),
  jobId: z.string().nullable().optional(),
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
    const parsed = updateCandidateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Données de modification invalides.", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const actorEmail =
      request.headers.get("x-recruiter-email") ||
      request.headers.get("x-actor-email") ||
      "recruiter@zen.com";

    const previous = await prisma.candidate.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        location: true,
        factualSummary: true,
        jobId: true,
        pipelineStatus: true,
        hiringDecision: true,
      },
    });

    if (!previous) {
      return NextResponse.json(
        { success: false, error: "Candidat introuvable." },
        { status: 404 }
      );
    }

    // Validate status transition if pipelineStatus is changing
    if (parsed.data.pipelineStatus && parsed.data.pipelineStatus !== previous.pipelineStatus) {
      if (!isValidPipelineTransition(previous.pipelineStatus, parsed.data.pipelineStatus)) {
        return NextResponse.json(
          {
            success: false,
            error: `Transition de statut invalide : impossible de passer directement de ${previous.pipelineStatus} à ${parsed.data.pipelineStatus}.`,
          },
          { status: 400 }
        );
      }
    }

    // If jobId is changing to a non-null value, verify target job exists
    if (parsed.data.jobId && parsed.data.jobId !== previous.jobId) {
      const targetJob = await prisma.job.findUnique({
        where: { id: parsed.data.jobId },
        select: { id: true },
      });
      if (!targetJob) {
        return NextResponse.json(
          { success: false, error: "L'offre d'emploi spécifiée est introuvable." },
          { status: 400 }
        );
      }
    }

    const updatePayload: Record<string, any> = {};
    if (parsed.data.fullName !== undefined) updatePayload.fullName = parsed.data.fullName;
    if (parsed.data.email !== undefined) updatePayload.email = parsed.data.email;
    if (parsed.data.phone !== undefined) updatePayload.phone = parsed.data.phone;
    if (parsed.data.location !== undefined) updatePayload.location = parsed.data.location;
    if (parsed.data.factualSummary !== undefined) updatePayload.factualSummary = parsed.data.factualSummary;
    if (parsed.data.jobId !== undefined) updatePayload.jobId = parsed.data.jobId;
    if (parsed.data.pipelineStatus !== undefined) updatePayload.pipelineStatus = parsed.data.pipelineStatus;
    if (parsed.data.hiringDecision !== undefined) updatePayload.hiringDecision = parsed.data.hiringDecision;

    const updated = await prisma.candidate.update({
      where: { id: params.id },
      data: updatePayload,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        location: true,
        factualSummary: true,
        jobId: true,
        pipelineStatus: true,
        hiringDecision: true,
        updatedAt: true,
      },
    });

    // Audit: Application status transition
    if (parsed.data.pipelineStatus && parsed.data.pipelineStatus !== previous.pipelineStatus) {
      await auditService.log({
        actorEmail,
        action: AuditAction.APPLICATION_STATUS_CHANGED,
        targetEntity: "Candidate",
        targetId: updated.id,
        metadata: {
          previousStatus: previous.pipelineStatus,
          newStatus: updated.pipelineStatus,
          candidateName: previous.fullName,
        },
      });
    }

    // Audit: Hiring decision change
    if (parsed.data.hiringDecision && parsed.data.hiringDecision !== previous.hiringDecision) {
      await auditService.log({
        actorEmail,
        action: AuditAction.HIRING_DECISION_UPDATED,
        targetEntity: "Candidate",
        targetId: updated.id,
        metadata: {
          previousDecision: previous.hiringDecision,
          newDecision: updated.hiringDecision,
          candidateName: previous.fullName,
        },
      });
    }

    // Audit: Candidate profile metadata updated
    const profileFieldsChanged = [
      parsed.data.fullName !== undefined && parsed.data.fullName !== previous.fullName ? "fullName" : null,
      parsed.data.email !== undefined && parsed.data.email !== previous.email ? "email" : null,
      parsed.data.phone !== undefined && parsed.data.phone !== previous.phone ? "phone" : null,
      parsed.data.location !== undefined && parsed.data.location !== previous.location ? "location" : null,
      parsed.data.jobId !== undefined && parsed.data.jobId !== previous.jobId ? "jobId" : null,
      parsed.data.factualSummary !== undefined && parsed.data.factualSummary !== previous.factualSummary ? "factualSummary" : null,
    ].filter(Boolean) as string[];

    if (profileFieldsChanged.length > 0) {
      await auditService.log({
        actorEmail,
        action: AuditAction.CANDIDATE_UPDATED,
        targetEntity: "Candidate",
        targetId: updated.id,
        metadata: {
          changedFields: profileFieldsChanged,
          candidateName: updated.fullName,
        },
      });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error(`[API Error PATCH /api/candidates/${params.id}]:`, err);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la mise à jour du dossier candidat." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const actorEmail =
      request.headers.get("x-recruiter-email") ||
      request.headers.get("x-actor-email") ||
      "recruiter@zen.com";

    const candidate = await prisma.candidate.findUnique({
      where: { id: params.id },
      include: {
        documents: {
          select: { fileKey: true },
        },
      },
    });

    if (!candidate) {
      return NextResponse.json(
        { success: false, error: "Candidat introuvable." },
        { status: 404 }
      );
    }

    // Delete associated physical documents from storage
    const storage = getStorageService();
    for (const doc of candidate.documents) {
      try {
        await storage.delete(doc.fileKey);
      } catch (storageErr) {
        console.warn(`[Storage Delete Warning] Could not remove file ${doc.fileKey}:`, storageErr);
      }
    }

    // Detach any candidates that reference this candidate as duplicateOfId
    // to prevent foreign key constraint violations
    await prisma.candidate.updateMany({
      where: { duplicateOfId: params.id },
      data: { duplicateOfId: null },
    });

    // Delete candidate from PostgreSQL (Prisma relations cascade)
    await prisma.candidate.delete({
      where: { id: params.id },
    });

    // Record audit event
    await auditService.log({
      actorEmail,
      action: AuditAction.CANDIDATE_DELETED,
      targetEntity: "Candidate",
      targetId: params.id,
      metadata: {
        fullName: candidate.fullName,
        email: candidate.email,
        jobId: candidate.jobId,
        deletedAt: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Candidat supprimé avec succès.",
      candidateId: params.id,
    });
  } catch (err: any) {
    console.error(`[API Error DELETE /api/candidates/${params.id}]:`, err);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la suppression du candidat." },
      { status: 500 }
    );
  }
}
