import { prisma } from "@/lib/prisma";
import {
  CriteriaAssessmentService,
  getCriteriaAssessmentService,
} from "@/server/integrations/ai/criteria-assessment.service";
import { OverrideAssessmentInput, CreateNoteInput, InterviewQuestionsResult } from "@/types/assessment";
import { AssessmentStatus } from "@prisma/client";

export interface CandidateAssessmentView {
  candidateId: string;
  candidateName: string;
  jobId: string;
  jobTitle: string;
  assessedAt: string;
  summary: {
    totalCriteria: number;
    foundCount: number;
    unclearCount: number;
    notFoundCount: number;
  };
  assessments: {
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
  }[];
  interviewQuestions: InterviewQuestionsResult["questions"];
  factualSummary?: string | null;
}

export class AssessmentService {
  constructor(
    private readonly criteriaAiService: CriteriaAssessmentService = getCriteriaAssessmentService()
  ) {}

  /**
   * Assigns a candidate to a job.
   */
  async assignCandidateToJob(candidateId: string, jobId: string) {
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new Error("Poste introuvable.");
    }

    return prisma.candidate.update({
      where: { id: candidateId },
      data: { jobId },
      select: { id: true, fullName: true, jobId: true },
    });
  }

  /**
   * Runs or re-runs responsible AI criteria assessment for a candidate against a job.
   * Upserts CriterionAssessment records (idempotent, no duplicates).
   */
  async runCandidateAssessment(candidateId: string, jobIdOverride?: string): Promise<CandidateAssessmentView> {
    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
      include: {
        facts: true,
        job: {
          include: {
            criteria: {
              orderBy: { createdAt: "asc" },
            },
          },
        },
      },
    });

    if (!candidate) {
      throw new Error("Candidat introuvable.");
    }

    const targetJobId = jobIdOverride || candidate.jobId;
    if (!targetJobId) {
      throw new Error("Le candidat doit être associé à une offre d'emploi avant de lancer l'évaluation des critères.");
    }

    let targetJob = candidate.job;
    if (jobIdOverride && (!targetJob || targetJob.id !== jobIdOverride)) {
      targetJob = await prisma.job.findUnique({
        where: { id: jobIdOverride },
        include: {
          criteria: {
            orderBy: { createdAt: "asc" },
          },
        },
      });

      if (!targetJob) {
        throw new Error("Offre d'emploi introuvable.");
      }

      // Update candidate's assigned job
      await prisma.candidate.update({
        where: { id: candidateId },
        data: { jobId: jobIdOverride },
      });
    }

    if (!targetJob) {
      throw new Error("Offre d'emploi introuvable pour ce candidat.");
    }

    if (targetJob.criteria.length === 0) {
      throw new Error("Cette offre d'emploi ne contient aucun critère d'évaluation. Veuillez en ajouter d'abord.");
    }

    // 1. Prepare structured facts and criteria summaries
    const factsSummary = candidate.facts.map((f) => ({
      id: f.id,
      factType: f.factType,
      title: f.title,
      organization: f.organization,
      startDate: f.startDate,
      endDate: f.endDate,
      description: f.description,
      sourceEvidence: f.sourceEvidence,
    }));

    const criteriaSummary = targetJob.criteria.map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      importance: c.importance,
    }));

    // 2. Call decoupled AI operations
    // AI-02: Criteria Analysis
    const aiAssessmentResult = await this.criteriaAiService.analyzeCriteria(factsSummary, criteriaSummary);

    // AI-03: Factual Summary (if not already set or updating)
    let factualSummary = candidate.factualSummary;
    try {
      factualSummary = await this.criteriaAiService.generateFactualSummary(factsSummary);
      await prisma.candidate.update({
        where: { id: candidateId },
        data: { factualSummary },
      });
    } catch {
      // Non-blocking fallback
    }

    // AI-04: Interview Questions based on gaps/unclear criteria
    let interviewQuestions: InterviewQuestionsResult["questions"] = [];
    try {
      const qResult = await this.criteriaAiService.generateInterviewQuestions(
        aiAssessmentResult.evaluations,
        criteriaSummary
      );
      interviewQuestions = qResult.questions;

      if (interviewQuestions.length > 0) {
        await prisma.workflowEvent.create({
          data: {
            candidateId,
            workflowType: "APPLICATION_INGESTION",
            status: "COMPLETED",
            payload: { interviewQuestions },
          },
        });
      }
    } catch {
      // Non-blocking fallback
      interviewQuestions = [];
    }

    // 3. Persist CriterionAssessment records (Upsert to avoid duplicates)
    for (const evaluation of aiAssessmentResult.evaluations) {
      const evidenceQuote = evaluation.evidenceQuotes.join("\n\n");
      const status = evaluation.status as AssessmentStatus;

      await prisma.criterionAssessment.upsert({
        where: {
          candidateId_criterionId: {
            candidateId,
            criterionId: evaluation.criterionId,
          },
        },
        create: {
          candidateId,
          criterionId: evaluation.criterionId,
          status,
          evidenceQuote: evidenceQuote || null,
          reasoning: evaluation.explanation,
          isHumanOverridden: false,
        },
        update: {
          status,
          evidenceQuote: evidenceQuote || null,
          reasoning: evaluation.explanation,
          isHumanOverridden: false,
          humanOverrideNotes: null,
          updatedAt: new Date(),
        },
      });
    }

    // 4. Return complete assessment view
    return this.getCandidateAssessmentView(candidateId, targetJob.id, interviewQuestions);
  }

  /**
   * Retrieves current assessment view for a candidate and job.
   */
  async getCandidateAssessmentView(
    candidateId: string,
    jobId?: string,
    inMemoryQuestions?: InterviewQuestionsResult["questions"]
  ): Promise<CandidateAssessmentView> {
    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
      include: {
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
      },
    });

    if (!candidate) {
      throw new Error("Candidat introuvable.");
    }

    const job = candidate.job;
    const assessments = candidate.assessments.filter((a) => !jobId || a.criterion.jobId === jobId);

    let foundCount = 0;
    let unclearCount = 0;
    let notFoundCount = 0;

    for (const a of assessments) {
      if (a.status === "FOUND") foundCount++;
      else if (a.status === "UNCLEAR") unclearCount++;
      else if (a.status === "NOT_FOUND") notFoundCount++;
    }

    return {
      candidateId: candidate.id,
      candidateName: candidate.fullName,
      jobId: job?.id || "",
      jobTitle: job?.title || "Non rattaché",
      assessedAt: assessments[0]?.updatedAt.toISOString() || new Date().toISOString(),
      summary: {
        totalCriteria: job?.criteria.length || assessments.length,
        foundCount,
        unclearCount,
        notFoundCount,
      },
      assessments: assessments.map((a) => ({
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
      interviewQuestions: await (async () => {
        if (inMemoryQuestions && inMemoryQuestions.length > 0) {
          return inMemoryQuestions;
        }
        const event = await prisma.workflowEvent.findFirst({
          where: { candidateId, workflowType: "APPLICATION_INGESTION" },
          orderBy: { createdAt: "desc" },
        });
        if (event?.payload && typeof event.payload === "object" && "interviewQuestions" in event.payload) {
          return (event.payload as any).interviewQuestions || [];
        }
        return [];
      })(),
      factualSummary: candidate.factualSummary,
    };
  }

  /**
   * Recruiter manual override of an individual criterion assessment.
   */
  async overrideCriterionAssessment(assessmentId: string, input: OverrideAssessmentInput) {
    const existing = await prisma.criterionAssessment.findUnique({
      where: { id: assessmentId },
    });

    if (!existing) {
      throw new Error("Évaluation de critère introuvable.");
    }

    return prisma.criterionAssessment.update({
      where: { id: assessmentId },
      data: {
        status: input.status,
        isHumanOverridden: true,
        humanOverrideNotes: input.humanOverrideNotes,
      },
      include: {
        criterion: true,
      },
    });
  }

  /**
   * Adds an internal human recruiter note.
   */
  async addCandidateNote(candidateId: string, input: CreateNoteInput) {
    const candidateExists = await prisma.candidate.findUnique({
      where: { id: candidateId },
    });

    if (!candidateExists) {
      throw new Error("Candidat introuvable.");
    }

    return prisma.note.create({
      data: {
        candidateId,
        authorName: input.authorName,
        content: input.content,
      },
    });
  }

  /**
   * Lists chronological recruiter notes for a candidate.
   */
  async listCandidateNotes(candidateId: string) {
    return prisma.note.findMany({
      where: { candidateId },
      orderBy: { createdAt: "desc" },
    });
  }
}

let assessmentServiceInstance: AssessmentService | null = null;

export function getAssessmentService(): AssessmentService {
  if (!assessmentServiceInstance) {
    assessmentServiceInstance = new AssessmentService();
  }
  return assessmentServiceInstance;
}
