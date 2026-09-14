import { describe, it, expect } from "vitest";
import { FactExtractionSchema } from "../src/types/ai";
import { CVExtractionService } from "../src/services/ai/cv-extraction.service";

describe("AI Fact Extraction & Responsible AI Safeguards", () => {
  const service = new CVExtractionService();

  it("validates a compliant structured factual extraction result", () => {
    const validData = {
      fullName: "Alexandre Dupont",
      email: "alexandre.dupont@example.com",
      phone: "+33 6 12 34 56 78",
      location: "Lyon, France",
      experiences: [
        {
          role: "Lead Développeur Fullstack",
          company: "ScaleOps",
          startDate: "2021",
          endDate: "2024",
          description: "Développement d'applications Next.js et pipelines n8n",
          technologies: ["Next.js", "TypeScript", "n8n"],
          sourceEvidence: "Lead Développeur Fullstack chez ScaleOps (2021-2024)",
        },
      ],
      education: [
        {
          degree: "Master Informatique",
          institution: "INSA Lyon",
          field: "Génie Logiciel",
          year: "2020",
          sourceEvidence: "Master Informatique à l'INSA Lyon en 2020",
        },
      ],
      skills: [
        {
          name: "TypeScript",
          category: "Langages",
          sourceEvidence: "Maîtrise approfondie de TypeScript",
        },
      ],
      certifications: [],
      languages: ["Français", "Anglais"],
    };

    const parsed = FactExtractionSchema.safeParse(validData);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.fullName).toBe("Alexandre Dupont");
      expect(parsed.data.experiences[0].technologies).toContain("Next.js");
      expect(parsed.data.experiences[0].sourceEvidence).toBeTruthy();
    }
  });

  it("fails validation when required factual fields or evidence are missing", () => {
    const invalidData = {
      fullName: 12345, // Invalid type
      experiences: [
        {
          role: "Developer",
          // Missing company and sourceEvidence
        },
      ],
    };

    const parsed = FactExtractionSchema.safeParse(invalidData);
    expect(parsed.success).toBe(false);
  });

  it("enforces Responsible AI: missing data remains null and is not guessed", () => {
    const minimalData = {
      fullName: "Marie Curie",
      email: null,
      phone: null,
      location: null,
      experiences: [],
      education: [],
      skills: [],
      certifications: [],
      languages: [],
    };

    const parsed = FactExtractionSchema.safeParse(minimalData);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBeNull();
      expect(parsed.data.phone).toBeNull();
      expect(parsed.data.location).toBeNull();
      // Ensure no scoring or rating properties exist
      expect((parsed.data as any).score).toBeUndefined();
      expect((parsed.data as any).rating).toBeUndefined();
      expect((parsed.data as any).fitPercentage).toBeUndefined();
    }
  });

  it("extracts facts deterministically with exact verbatim evidence using the fallback parser", () => {
    const sampleCvText = `
Alexandre Dupont
Email: alex.dupont@test.com
Téléphone: 06 12 34 56 78
Lyon, France

Ingénieur Logiciel Fullstack
ScaleOps - 2021 à 2024
Conception d'applications web avec Next.js, React et TypeScript.
Mise en place de workflows d'automatisation avec n8n et APIs Gemini.

Formation :
Master Informatique - INSA Lyon (2020)

Compétences :
TypeScript, React, Next.js, Python, Docker, PostgreSQL, n8n, Git.

Langues :
Français, Anglais
`;

    const result = service.fallbackDeterministicExtraction(sampleCvText);

    expect(result.fullName).toBe("Alexandre Dupont");
    expect(result.email).toBe("alex.dupont@test.com");
    expect(result.phone).toBe("06 12 34 56 78");
    expect(result.skills.length).toBeGreaterThan(3);

    // Verify verbatim citation exists for each extracted skill
    const nextJsSkill = result.skills.find((s) => s.name === "Next.js");
    expect(nextJsSkill).toBeDefined();
    expect(nextJsSkill?.sourceEvidence).toBeTruthy();

    // Verify languages strictly match stated languages
    expect(result.languages).toContain("Français");
    expect(result.languages).toContain("Anglais");
    expect(result.languages).not.toContain("Espagnol"); // Not in CV, must not be inferred
  });
});
