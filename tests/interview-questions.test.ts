import { describe, it, expect, vi } from "vitest";
import { CriteriaAssessmentService } from "../src/services/ai/criteria-assessment.service";
import { interviewQuestionsResultSchema, factualSummaryResultSchema } from "../src/types/assessment";
import { IGeminiService } from "../src/services/ai/gemini.service";
import { CriterionCategory, CriterionImportance } from "@prisma/client";

describe("Interview Questions & Factual Summary Generation", () => {
  it("generates compliant interview questions targeting gaps and ambiguities", async () => {
    const mockEvaluations = [
      {
        criterionId: "crit-k8s",
        status: "UNCLEAR" as const,
        explanation: "Connaissance basique sans preuve en production.",
        evidenceQuotes: ["Docker en local"],
      },
      {
        criterionId: "crit-n8n",
        status: "NOT_FOUND" as const,
        explanation: "Non mentionné dans le CV.",
        evidenceQuotes: [],
      },
    ];

    const mockCriteria = [
      {
        id: "crit-k8s",
        title: "Kubernetes en production",
        category: CriterionCategory.TECHNICAL_SKILL,
        importance: CriterionImportance.REQUIRED,
      },
      {
        id: "crit-n8n",
        title: "Automatisation n8n",
        category: CriterionCategory.AUTOMATION,
        importance: CriterionImportance.PREFERRED,
      },
    ];

    const mockGemini: IGeminiService = {
      isConfigured: () => true,
      getModelName: () => "gemini-3.5-flash-lite",
      generateText: vi.fn(),
      generateStructuredJson: vi.fn().mockResolvedValue({
        questions: [
          {
            question: "Pouvez-vous décrire une situation où vous avez déployé un conteneur et géré des incidents en environnement de staging ou prod ?",
            relatedCriterionId: "crit-k8s",
            relatedCriterionTitle: "Kubernetes en production",
            rationale: "Permet de vérifier le niveau d'autonomie pratique du candidat sur l'orchestration.",
          },
          {
            question: "Avez-vous déjà conçu des automatisations de processus métier, que ce soit via n8n, des scripts ou d'autres outils ?",
            relatedCriterionId: "crit-n8n",
            relatedCriterionTitle: "Automatisation n8n",
            rationale: "Clarifie l'appétence et les compétences du candidat sur l'automatisation non explicitées dans le CV.",
          },
        ],
      }),
    };

    const service = new CriteriaAssessmentService(mockGemini);
    const result = await service.generateInterviewQuestions(mockEvaluations, mockCriteria);

    expect(result.questions.length).toBe(2);
    expect(result.questions[0].relatedCriterionId).toBe("crit-k8s");
    expect(result.questions[0].rationale).toBeTruthy();

    const parsed = interviewQuestionsResultSchema.safeParse(result);
    expect(parsed.success).toBe(true);
  });

  it("validates factual summary schema without evaluative adjectives", async () => {
    const mockFacts = [
      {
        id: "fact-1",
        factType: "EXPERIENCE",
        title: "Développeur Backend",
        organization: "Société X",
        sourceEvidence: "Développeur chez Société X",
      },
    ];

    const mockGemini: IGeminiService = {
      isConfigured: () => true,
      getModelName: () => "gemini-3.5-flash-lite",
      generateText: vi.fn(),
      generateStructuredJson: vi.fn().mockResolvedValue({
        summary: "Le candidat possède 3 années d'expérience en développement backend en environnement TypeScript et C#. Il a conçu des APIs REST et collaboré au sein d'équipes agiles. Il est titulaire d'un diplôme d'ingénieur en informatique.",
      }),
    };

    const service = new CriteriaAssessmentService(mockGemini);
    const summary = await service.generateFactualSummary(mockFacts);

    expect(summary).toContain("3 années d'expérience");
    expect(summary).not.toContain("brillant");
    expect(summary).not.toContain("excellent");
    expect(summary).not.toContain("médiocre");

    const parsed = factualSummaryResultSchema.safeParse({ summary });
    expect(parsed.success).toBe(true);
  });
});
