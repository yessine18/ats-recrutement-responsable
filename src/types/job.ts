import { z } from "zod";
import { CriterionCategory, CriterionImportance, JobStatus } from "@prisma/client";

// Criterion Creation / Validation Schema
export const createCriterionSchema = z.object({
  title: z.string().min(2, "Le titre du critère est requis (min 2 caractères)"),
  category: z.nativeEnum(CriterionCategory),
  importance: z.nativeEnum(CriterionImportance).default(CriterionImportance.REQUIRED),
});

export type CreateCriterionInput = z.infer<typeof createCriterionSchema>;

// Job Creation Schema
export const createJobSchema = z.object({
  title: z.string().min(2, "L'intitulé du poste est requis"),
  department: z.string().min(2, "Le département est requis"),
  location: z.string().min(2, "La localisation est requise"),
  description: z.string().min(10, "La description du poste est requise (min 10 caractères)"),
  status: z.nativeEnum(JobStatus).default(JobStatus.OPEN),
  criteria: z.array(createCriterionSchema).optional(),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;

// Job Update Schema
export const updateJobSchema = z.object({
  title: z.string().min(2).optional(),
  department: z.string().min(2).optional(),
  location: z.string().min(2).optional(),
  description: z.string().min(10).optional(),
  status: z.nativeEnum(JobStatus).optional(),
});

export type UpdateJobInput = z.infer<typeof updateJobSchema>;

// Job Response Model
export interface JobListItem {
  id: string;
  title: string;
  department: string;
  location: string;
  description: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  _count: {
    criteria: number;
    candidates: number;
  };
}

export interface JobDetail extends JobListItem {
  criteria: {
    id: string;
    jobId: string;
    title: string;
    category: CriterionCategory;
    importance: CriterionImportance;
    createdAt: string;
  }[];
  candidates: {
    id: string;
    fullName: string;
    email: string;
    pipelineStatus: string;
    createdAt: string;
  }[];
}
