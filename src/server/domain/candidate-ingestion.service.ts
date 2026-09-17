import { prisma } from "@/lib/prisma";
import { getStorageService } from "@/server/integrations/storage/storage.service";
import { getDocumentExtractorService, UnreadableDocumentError } from "@/server/integrations/parsing/extractor.service";
import { getCVExtractionService } from "@/server/integrations/ai/cv-extraction.service";
import { CandidateDTO, CandidateIngestionResult } from "@/types/candidate";
import { randomUUID } from "crypto";
import { auditService, AuditAction } from "./audit.service";

export interface IngestionOptions {
  jobId?: string;
  fileBuffer: Buffer;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

export class CandidateIngestionService {
  private storage = getStorageService();
  private extractor = getDocumentExtractorService();
  private aiExtractor = getCVExtractionService();

  async ingestCandidate(options: IngestionOptions): Promise<CandidateIngestionResult> {
    const { fileBuffer, fileName, mimeType, fileSize, jobId } = options;

    // 1. File validation
    if (fileSize > 10 * 1024 * 1024) {
      return {
        success: false,
        error: "Le fichier dépasse la taille maximale autorisée de 10 Mo.",
      };
    }

    const candidateId = randomUUID();
    const fileExtension = fileName.split(".").pop() || "pdf";
    const fileKey = `cvs/${candidateId}/${randomUUID()}.${fileExtension}`;

    // 2. Upload file to storage
    try {
      await this.storage.upload(fileKey, fileBuffer, mimeType);
    } catch (err: any) {
      return {
        success: false,
        error: `Échec du stockage du document: ${err.message || "Erreur de stockage."}`,
      };
    }

    // 3. Extract text from CV document
    let rawText = "";
    try {
      const extractionResult = await this.extractor.extractText(fileBuffer, mimeType, fileName);
      rawText = extractionResult.text;
    } catch (err: any) {
      // If unreadable document (scanned image/empty), handle gracefully (CASE-01)
      if (err instanceof UnreadableDocumentError) {
        // Record document in FAILED_EMPTY state but preserve candidate record for manual entry
        const retentionExpiresAt = new Date();
        retentionExpiresAt.setDate(retentionExpiresAt.getDate() + 730);

        const created = await prisma.candidate.create({
          data: {
            id: candidateId,
            jobId: jobId || null,
            fullName: fileName.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " "),
            email: "non-detecte@example.com",
            pipelineStatus: "NEW",
            retentionExpiresAt,
            documents: {
              create: {
                fileKey,
                fileName,
                mimeType,
                fileSize,
                rawText: "",
                parsingStatus: "FAILED_EMPTY",
                parsingError: err.message,
              },
            },
            consent: {
              create: {
                hasConsented: true,
                consentSource: "Upload recruteur",
              },
            },
          },
          include: {
            documents: true,
            facts: true,
          },
        });

        await auditService.log({
          action: AuditAction.CANDIDATE_CREATED,
          targetEntity: "Candidate",
          targetId: created.id,
          metadata: {
            fullName: created.fullName,
            email: created.email,
            jobId: created.jobId,
            fileName,
            unreadableDocument: true,
          },
        });

        return {
          success: true,
          candidateId: created.id,
          candidate: this.mapToDTO(created),
          warning: "Document non extractible : Le CV ne contient pas de texte lisible (image scannée ou format protégé). La fiche candidat a été créée pour saisie manuelle.",
        };
      }

      return {
        success: false,
        error: `Erreur d'extraction du texte: ${err.message}`,
      };
    }

    // 4. AI Fact Extraction
    let extractedFacts;
    try {
      extractedFacts = await this.aiExtractor.extractFacts(rawText);
    } catch (err: any) {
      return {
        success: false,
        error: `Erreur lors de l'extraction IA: ${err.message}`,
      };
    }

    const candidateEmail = extractedFacts.email?.toLowerCase().trim() || `candidat-${candidateId.slice(0, 8)}@example.com`;
    const candidatePhone = extractedFacts.phone?.trim() || null;

    // 5. Lightweight duplicate detection (exact email or exact phone - CASE-02)
    let isDuplicate = false;
    let duplicateOfId: string | null = null;

    if (extractedFacts.email) {
      const existingByEmail = await prisma.candidate.findFirst({
        where: { email: candidateEmail },
      });
      if (existingByEmail) {
        isDuplicate = true;
        duplicateOfId = existingByEmail.id;
      }
    }

    if (!isDuplicate && candidatePhone) {
      const existingByPhone = await prisma.candidate.findFirst({
        where: { phone: candidatePhone },
      });
      if (existingByPhone) {
        isDuplicate = true;
        duplicateOfId = existingByPhone.id;
      }
    }

    // 6. Calculate retention expiration date (730 days / 24 months)
    const retentionExpiresAt = new Date();
    retentionExpiresAt.setDate(retentionExpiresAt.getDate() + 730);

    // 7. Atomic transaction commit
    const factsToCreate: any[] = [];

    // Map experiences
    for (const exp of extractedFacts.experiences) {
      factsToCreate.push({
        factType: "EXPERIENCE",
        title: exp.role,
        organization: exp.company,
        startDate: exp.startDate,
        endDate: exp.endDate,
        description: exp.description,
        sourceEvidence: exp.sourceEvidence,
      });
    }

    // Map education
    for (const edu of extractedFacts.education) {
      factsToCreate.push({
        factType: "EDUCATION",
        title: edu.degree,
        organization: edu.institution,
        startDate: null,
        endDate: edu.year,
        description: edu.field ? `Domaine: ${edu.field}` : null,
        sourceEvidence: edu.sourceEvidence,
      });
    }

    // Map skills
    for (const skill of extractedFacts.skills) {
      factsToCreate.push({
        factType: "SKILL",
        title: skill.name,
        organization: skill.category,
        description: skill.category ? `Catégorie: ${skill.category}` : null,
        sourceEvidence: skill.sourceEvidence,
      });
    }

    // Map certifications
    for (const cert of extractedFacts.certifications) {
      factsToCreate.push({
        factType: "CERTIFICATION",
        title: cert.name,
        organization: cert.issuer,
        endDate: cert.date,
        sourceEvidence: `Certification: ${cert.name}${cert.issuer ? ` (${cert.issuer})` : ""}`,
      });
    }

    // Map languages
    for (const lang of extractedFacts.languages) {
      factsToCreate.push({
        factType: "LANGUAGE",
        title: lang,
        sourceEvidence: `Langue mentionnée dans le CV: ${lang}`,
      });
    }

    const created = await prisma.candidate.create({
      data: {
        id: candidateId,
        jobId: jobId || null,
        fullName: extractedFacts.fullName || "Candidat",
        email: candidateEmail,
        phone: candidatePhone,
        location: extractedFacts.location,
        pipelineStatus: "NEW",
        isDuplicate,
        duplicateOfId,
        retentionExpiresAt,
        documents: {
          create: {
            fileKey,
            fileName,
            mimeType,
            fileSize,
            rawText,
            parsingStatus: "SUCCESS",
          },
        },
        facts: {
          create: factsToCreate,
        },
        consent: {
          create: {
            hasConsented: true,
            consentSource: "Upload direct recruteur",
          },
        },
      },
      include: {
        documents: true,
        facts: true,
      },
    });

    await auditService.log({
      action: AuditAction.CANDIDATE_CREATED,
      targetEntity: "Candidate",
      targetId: created.id,
      metadata: {
        fullName: created.fullName,
        email: created.email,
        jobId: created.jobId,
        fileName,
        isDuplicate: isDuplicate ?? false,
      },
    });

    return {
      success: true,
      candidateId: created.id,
      candidate: this.mapToDTO(created),
      isDuplicate,
      warning: isDuplicate
        ? "Doublon potentiel détecté : Un candidat avec cet email ou téléphone existe déjà dans la base."
        : undefined,
    };
  }

  private mapToDTO(candidate: any): CandidateDTO {
    const doc = candidate.documents?.[0];
    return {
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
            candidateId: doc.candidateId,
            fileKey: doc.fileKey,
            fileName: doc.fileName,
            mimeType: doc.mimeType,
            fileSize: doc.fileSize,
            parsingStatus: doc.parsingStatus,
            parsingError: doc.parsingError,
            createdAt: doc.createdAt.toISOString(),
            downloadUrl: `/api/documents/${doc.fileKey}`,
          }
        : null,
      facts: candidate.facts?.map((f: any) => ({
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
    };
  }
}

let ingestionServiceInstance: CandidateIngestionService | null = null;

export function getCandidateIngestionService(): CandidateIngestionService {
  if (!ingestionServiceInstance) {
    ingestionServiceInstance = new CandidateIngestionService();
  }
  return ingestionServiceInstance;
}
