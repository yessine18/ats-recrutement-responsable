import { prisma } from "@/lib/prisma";
import { CreateJobInput, UpdateJobInput, CreateCriterionInput, JobListItem, JobDetail } from "@/types/job";
import { JobStatus } from "@prisma/client";
import { auditService, AuditAction } from "./audit.service";

export class JobService {
  /**
   * Lists all jobs with their criteria and candidate counts.
   */
  async listJobs(status?: JobStatus): Promise<JobListItem[]> {
    const where = status ? { status } : {};

    const jobs = await prisma.job.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            criteria: true,
            candidates: true,
          },
        },
      },
    });

    return jobs.map((j) => ({
      id: j.id,
      title: j.title,
      department: j.department,
      location: j.location,
      description: j.description,
      status: j.status,
      createdAt: j.createdAt.toISOString(),
      updatedAt: j.updatedAt.toISOString(),
      _count: j._count,
    }));
  }

  /**
   * Retrieves full details for a single job including criteria and candidates.
   */
  async getJobById(id: string): Promise<JobDetail | null> {
    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        criteria: {
          orderBy: { createdAt: "asc" },
        },
        candidates: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            fullName: true,
            email: true,
            pipelineStatus: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            criteria: true,
            candidates: true,
          },
        },
      },
    });

    if (!job) return null;

    return {
      id: job.id,
      title: job.title,
      department: job.department,
      location: job.location,
      description: job.description,
      status: job.status,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
      _count: job._count,
      criteria: job.criteria.map((c) => ({
        id: c.id,
        jobId: c.jobId,
        title: c.title,
        category: c.category,
        importance: c.importance,
        createdAt: c.createdAt.toISOString(),
      })),
      candidates: job.candidates.map((cand) => ({
        id: cand.id,
        fullName: cand.fullName,
        email: cand.email,
        pipelineStatus: cand.pipelineStatus,
        createdAt: cand.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Creates a new job with optional criteria in a single transaction.
   */
  async createJob(input: CreateJobInput, actorEmail?: string): Promise<JobDetail> {
    const createdJob = await prisma.$transaction(async (tx) => {
      const job = await tx.job.create({
        data: {
          title: input.title,
          department: input.department,
          location: input.location,
          description: input.description,
          status: input.status,
        },
      });

      if (input.criteria && input.criteria.length > 0) {
        await tx.jobCriterion.createMany({
          data: input.criteria.map((c) => ({
            jobId: job.id,
            title: c.title,
            category: c.category,
            importance: c.importance,
          })),
        });
      }

      await auditService.log(
        {
          actorEmail,
          action: AuditAction.JOB_CREATED,
          targetEntity: "Job",
          targetId: job.id,
          metadata: {
            title: job.title,
            department: job.department,
            status: job.status,
            criteriaCount: input.criteria?.length || 0,
          },
        },
        tx
      );

      return job;
    });

    const fullJob = await this.getJobById(createdJob.id);
    if (!fullJob) {
      throw new Error("Erreur inattendue lors de la récupération du poste créé.");
    }
    return fullJob;
  }

  /**
   * Updates an existing job's metadata or status.
   */
  async updateJob(id: string, input: UpdateJobInput, actorEmail?: string): Promise<JobDetail> {
    const previous = await prisma.job.findUnique({
      where: { id },
      select: { id: true, title: true, status: true },
    });

    await prisma.job.update({
      where: { id },
      data: {
        ...(input.title && { title: input.title }),
        ...(input.department && { department: input.department }),
        ...(input.location && { location: input.location }),
        ...(input.description && { description: input.description }),
        ...(input.status && { status: input.status }),
      },
    });

    const isArchived = input.status === JobStatus.CLOSED && previous?.status !== JobStatus.CLOSED;

    await auditService.log({
      actorEmail,
      action: isArchived ? AuditAction.JOB_ARCHIVED : AuditAction.JOB_UPDATED,
      targetEntity: "Job",
      targetId: id,
      metadata: {
        title: input.title || previous?.title,
        previousStatus: previous?.status,
        newStatus: input.status,
      },
    });

    const updated = await this.getJobById(id);
    if (!updated) {
      throw new Error("Poste introuvable après mise à jour.");
    }
    return updated;
  }

  /**
   * Adds a single criterion to a job.
   */
  async addCriterion(jobId: string, input: CreateCriterionInput) {
    const jobExists = await prisma.job.findUnique({ where: { id: jobId } });
    if (!jobExists) {
      throw new Error("Poste introuvable.");
    }

    return prisma.jobCriterion.create({
      data: {
        jobId,
        title: input.title,
        category: input.category,
        importance: input.importance,
      },
    });
  }

  /**
   * Deletes a criterion from a job.
   */
  async deleteCriterion(jobId: string, criterionId: string) {
    return prisma.jobCriterion.delete({
      where: {
        id: criterionId,
        jobId,
      },
    });
  }

  /**
   * Deletes a job only if it has 0 associated candidates.
   * If candidates are enrolled, throws an Error instructing the caller to archive the job instead.
   */
  async deleteJob(id: string, actorEmail?: string): Promise<{ success: boolean; id: string }> {
    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        _count: {
          select: { candidates: true },
        },
      },
    });

    if (!job) {
      const err: any = new Error("Offre d'emploi introuvable.");
      err.code = "NOT_FOUND";
      throw err;
    }

    if (job._count.candidates > 0) {
      const err: any = new Error(
        "Impossible de supprimer un poste avec des candidats associés. Veuillez archiver le poste."
      );
      err.code = "JOB_HAS_CANDIDATES";
      throw err;
    }

    await prisma.$transaction(async (tx) => {
      await tx.job.delete({
        where: { id },
      });

      await auditService.log(
        {
          actorEmail,
          action: AuditAction.JOB_DELETED,
          targetEntity: "Job",
          targetId: id,
          metadata: {
            title: job.title,
            department: job.department,
            deletedAt: new Date().toISOString(),
          },
        },
        tx
      );
    });

    return { success: true, id };
  }
}

let jobServiceInstance: JobService | null = null;

export function getJobService(): JobService {
  if (!jobServiceInstance) {
    jobServiceInstance = new JobService();
  }
  return jobServiceInstance;
}
