import { describe, it, expect } from "vitest";
import { createJobSchema, createCriterionSchema, updateJobSchema } from "../src/types/job";
import { CriterionCategory, CriterionImportance, JobStatus } from "@prisma/client";

describe("Job and Criterion Validation", () => {
  it("validates a compliant job creation schema", () => {
    const validJob = {
      title: "Senior Fullstack AI Engineer",
      department: "Ingénierie & Produit",
      location: "Paris (Hybride)",
      description: "Conception et développement de services modulaires Next.js et intégration de modèles Gemini.",
      status: JobStatus.OPEN,
      criteria: [
        {
          title: "Expérience Next.js et TypeScript",
          category: CriterionCategory.TECHNICAL_SKILL,
          importance: CriterionImportance.REQUIRED,
        },
        {
          title: "Automatisation de workflows",
          category: CriterionCategory.AUTOMATION,
          importance: CriterionImportance.PREFERRED,
        },
      ],
    };

    const parsed = createJobSchema.safeParse(validJob);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.title).toBe("Senior Fullstack AI Engineer");
      expect(parsed.data.criteria?.length).toBe(2);
      expect(parsed.data.status).toBe(JobStatus.OPEN);
    }
  });

  it("rejects an invalid job with missing required fields", () => {
    const invalidJob = {
      title: "",
      department: "RH",
      location: "Paris",
      description: "Court", // min 10 chars
    };

    const parsed = createJobSchema.safeParse(invalidJob);
    expect(parsed.success).toBe(false);
  });

  it("validates criterion creation schema with all supported categories", () => {
    const categories: CriterionCategory[] = [
      CriterionCategory.TECHNICAL_SKILL,
      CriterionCategory.AUTOMATION,
      CriterionCategory.ARCHITECTURE,
      CriterionCategory.EXPERIENCE,
      CriterionCategory.LANGUAGE,
    ];

    for (const cat of categories) {
      const criterion = {
        title: `Critère de test ${cat}`,
        category: cat,
        importance: CriterionImportance.REQUIRED,
      };
      const result = createCriterionSchema.safeParse(criterion);
      expect(result.success).toBe(true);
    }
  });

  it("validates job status updates", () => {
    const update = {
      status: JobStatus.CLOSED,
    };
    const parsed = updateJobSchema.safeParse(update);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.status).toBe(JobStatus.CLOSED);
    }
  });
});
