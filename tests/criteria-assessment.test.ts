import { describe, it, expect, vi } from "vitest";
import {
  CriteriaAssessmentService,
  CandidateFactSummary,
  JobCriterionSummary,
} from "../src/services/ai/criteria-assessment.service";
import { criteriaAssessmentResultSchema } from "../src/types/assessment";
import { IGeminiService } from "../src/services/ai/gemini.service";
import { CriterionCategory, CriterionImportance } from "@prisma/client";

describe("Responsible AI Criteria Assessment", () => {
  const mockFacts: CandidateFactSummary[] = [
    {
      id: "fact-1",
      factType: "EXPERIENCE",
      title: "Développeur Fullstack C# / .NET",
      organization: "TechCorp",
      startDate: "2021",
      endDate: "2024",
      description: "Développement d'APIs REST modulaires avec ASP.NET Core et PostgreSQL.",
      sourceEvidence: "Développeur Fullstack C# chez TechCorp : APIs REST ASP.NET Core",
    },
    {
      id: "fact-2",
      factType: "SKILL",
      title: "C#",
      organization: "Langages",
      sourceEvidence: "Langages : C#, TypeScript",
    },
    {
      id: "fact-3",
      factType: "SKILL",
      title: "Docker",
      organization: "DevOps",
      sourceEvidence: "Connaissance basique de Docker en environnement de dev",
    },
  ];

  const mockCriteria: JobCriterionSummary[] = [
    {
      id: "crit-1",
      title: "Expérience C# / ASP.NET Core",
      category: CriterionCategory.TECHNICAL_SKILL,
      importance: CriterionImportance.REQUIRED,
    },
    {
      id: "crit-2",
      title: "Conteneurisation et déploiement Kubernetes en production",
      category: CriterionCategory.TECHNICAL_SKILL,
      importance: CriterionImportance.REQUIRED,
    },
    {
      id: "crit-3",
      title: "Expérience en automatisation de workflows n8n",
      category: CriterionCategory.AUTOMATION,
      importance: CriterionImportance.PREFERRED,
    },
  ];

  it("classifies criteria into FOUND, UNCLEAR, and NOT_FOUND with verbatim quotes", async () => {
    const mockGemini: IGeminiService = {
      isConfigured: () => true,
      getModelName: () => "gemini-3.5-flash-lite",
      generateText: vi.fn(),
      generateStructuredJson: vi.fn().mockResolvedValue({
        evaluations: [
          {
            criterionId: "crit-1",
            status: "FOUND",
            explanation: "Le candidat a exercé en tant que développeur C# / ASP.NET Core chez TechCorp.",
            evidenceQuotes: [
              "Développeur Fullstack C# chez TechCorp : APIs REST ASP.NET Core",
              "Langages : C#, TypeScript",
            ],
          },
          {
            criterionId: "crit-2",
            status: "UNCLEAR",
            explanation: "Le CV mentionne une connaissance basique de Docker en dev, mais aucune mention de Kubernetes en production.",
            evidenceQuotes: ["Connaissance basique de Docker en environnement de dev"],
          },
          {
            criterionId: "crit-3",
            status: "NOT_FOUND",
            explanation: "Aucune mention d'automatisation n8n dans les faits extraits.",
            evidenceQuotes: [],
          },
        ],
      }),
    };

    const service = new CriteriaAssessmentService(mockGemini);
    const result = await service.analyzeCriteria(mockFacts, mockCriteria);

    expect(result.evaluations.length).toBe(3);

    // 1. Check FOUND
    const foundCrit = result.evaluations.find((e) => e.criterionId === "crit-1");
    expect(foundCrit?.status).toBe("FOUND");
    expect(foundCrit?.evidenceQuotes.length).toBeGreaterThan(0);
    expect(foundCrit?.evidenceQuotes[0]).toContain("TechCorp");

    // 2. Check UNCLEAR
    const unclearCrit = result.evaluations.find((e) => e.criterionId === "crit-2");
    expect(unclearCrit?.status).toBe("UNCLEAR");
    expect(unclearCrit?.explanation).toContain("Kubernetes");

    // 3. Check NOT_FOUND (must NOT be treated as negative evaluation)
    const notFoundCrit = result.evaluations.find((e) => e.criterionId === "crit-3");
    expect(notFoundCrit?.status).toBe("NOT_FOUND");
    expect(notFoundCrit?.evidenceQuotes).toEqual([]);

    // 4. Zero score / Zero ranking validation
    expect((result as any).score).toBeUndefined();
    expect((result as any).matchPercentage).toBeUndefined();
    expect((result as any).rating).toBeUndefined();
  });

  it("handles empty candidate facts by classifying all criteria as NOT_FOUND without calling AI", async () => {
    const mockGemini: IGeminiService = {
      isConfigured: () => true,
      getModelName: () => "gemini-3.5-flash-lite",
      generateText: vi.fn(),
      generateStructuredJson: vi.fn(),
    };

    const service = new CriteriaAssessmentService(mockGemini);
    const result = await service.analyzeCriteria([], mockCriteria);

    expect(mockGemini.generateStructuredJson).not.toHaveBeenCalled();
    expect(result.evaluations.length).toBe(3);
    expect(result.evaluations.every((e) => e.status === "NOT_FOUND")).toBe(true);
  });

  it("rejects invalid status schemas such as numeric scores or pass/fail flags", () => {
    const invalidResult = {
      evaluations: [
        {
          criterionId: "crit-1",
          status: "PASSED", // Invalid enum value
          explanation: "Test",
          evidenceQuotes: [],
        },
      ],
    };

    const parsed = criteriaAssessmentResultSchema.safeParse(invalidResult);
    expect(parsed.success).toBe(false);
  });

  it("ensures defensive completion if Gemini misses an evaluation for a criterion", async () => {
    const mockGemini: IGeminiService = {
      isConfigured: () => true,
      getModelName: () => "gemini-3.5-flash-lite",
      generateText: vi.fn(),
      // Only returns evaluation for crit-1, omitting crit-2 and crit-3
      generateStructuredJson: vi.fn().mockResolvedValue({
        evaluations: [
          {
            criterionId: "crit-1",
            status: "FOUND",
            explanation: "Compétence validée.",
            evidenceQuotes: ["C#"],
          },
        ],
      }),
    };

    const service = new CriteriaAssessmentService(mockGemini);
    const result = await service.analyzeCriteria(mockFacts, mockCriteria);

    expect(result.evaluations.length).toBe(3);
    const completedCrit2 = result.evaluations.find((e) => e.criterionId === "crit-2");
    expect(completedCrit2?.status).toBe("NOT_FOUND");
  });
});
