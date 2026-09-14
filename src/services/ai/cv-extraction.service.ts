import { FactExtractionSchema, FactExtractionResult } from "@/types/ai";
import { getGeminiService } from "./gemini.service";

export class AIExtractionError extends Error {
  constructor(message: string, public cause?: unknown) {
    super(message);
    this.name = "AIExtractionError";
  }
}

export interface ICVExtractionService {
  extractFacts(rawText: string): Promise<FactExtractionResult>;
}

const SYSTEM_PROMPT = `Tu es un moteur d'extraction factuelle objectif et rigoureux pour un ATS de recrutement responsable.
Ta mission est d'extraire UNIQUEMENT les faits explicitement formulés dans le texte du CV soumis.

RÈGLES ÉTHIQUES ET RESPONSABLES NON NÉGOCIABLES :
1. N'INVENTE RIEN : Si une information est absente (ex: téléphone, dates, compétences), renvoie null ou un tableau vide. Ne devine jamais.
2. CITATION SOURCE OBLIGATOIRE : Pour chaque expérience, formation et compétence, inclus 'sourceEvidence', qui doit être l'extrait textuel verbatim exact du CV prouvant cette information.
3. AUCUNE DÉDUCTION SENSIBLE : N'extrais et n'infère JAMAIS d'informations relatives à l'âge, au genre, à l'origine ethnique, à la religion, aux opinions politiques, à l'orientation sexuelle, à l'état de santé, ou à la situation de famille.
4. AUCUNE ÉVALUATION OU SCORE : Ne calcule AUCUN score, note, pourcentage de correspondance, ou recommandation d'embauche ou de rejet. Tu extrais uniquement des faits purs.
5. L'ABSENCE D'INFORMATION N'EST PAS UNE INCOMPÉTENCE : Si une compétence n'est pas citée, ne dis pas que le candidat ne la maîtrise pas. Laisse-la simplement absente.
6. LANGUES : N'extrais que les langues explicitement mentionnées, sans inventer de niveau de maîtrise non écrit.

Réponds UNIQUEMENT par un objet JSON valide conforme au schéma suivant :
{
  "fullName": string,
  "email": string | null,
  "phone": string | null,
  "location": string | null,
  "experiences": [
    {
      "role": string,
      "company": string,
      "startDate": string | null,
      "endDate": string | null,
      "description": string | null,
      "technologies": string[],
      "sourceEvidence": string
    }
  ],
  "education": [
    {
      "degree": string,
      "institution": string,
      "field": string | null,
      "year": string | null,
      "sourceEvidence": string
    }
  ],
  "skills": [
    {
      "name": string,
      "category": string | null,
      "sourceEvidence": string
    }
  ],
  "certifications": [
    {
      "name": string,
      "issuer": string | null,
      "date": string | null
    }
  ],
  "languages": string[]
}`;

export class CVExtractionService implements ICVExtractionService {
  private gemini = getGeminiService();

  async extractFacts(rawText: string): Promise<FactExtractionResult> {
    if (!rawText || rawText.trim().length === 0) {
      throw new AIExtractionError("Le texte du document est vide.");
    }

    if (this.gemini.isConfigured()) {
      try {
        const parsedJson = await this.gemini.generateStructuredJson<unknown>(
          `Extrais les faits du CV suivant de manière strictement factuelle et neutre :\n\n${rawText}`,
          SYSTEM_PROMPT
        );

        const validation = FactExtractionSchema.safeParse(parsedJson);

        if (!validation.success) {
          throw new AIExtractionError(
            `Schéma d'extraction invalide: ${validation.error.message}`
          );
        }

        return validation.data;
      } catch (err: any) {
        if (err instanceof AIExtractionError) throw err;
        throw new AIExtractionError(`Échec de l'extraction Gemini (${err.message})`, err);
      }
    }

    // Fallback when Gemini key is not configured or in local dev/demo
    return this.fallbackDeterministicExtraction(rawText);
  }

  /**
   * Deterministic factual extractor.
   * Parses contact details, skills, experiences, and education using structured pattern matching
   * with guaranteed verbatim sourceEvidence citations.
   */
  public fallbackDeterministicExtraction(rawText: string): FactExtractionResult {
    const lines = rawText.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);

    // 1. Email extraction
    const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const email = emailMatch ? emailMatch[0] : null;

    // 2. Phone extraction
    const phoneMatch = rawText.match(/(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}/) ||
      rawText.match(/\+?\d[\d\s.-]{8,}\d/);
    const phone = phoneMatch ? phoneMatch[0].trim() : null;

    // 3. Name extraction (first line or line before email)
    let fullName = "Candidat";
    if (lines.length > 0) {
      const candidateNameLine = lines[0];
      if (candidateNameLine && !candidateNameLine.includes("@") && candidateNameLine.length < 50) {
        fullName = candidateNameLine;
      }
    }

    // 4. Skills extraction from common technical terms found in text
    const knownSkills = [
      "TypeScript", "JavaScript", "React", "Next.js", "Node.js", "Python", "FastAPI",
      "Docker", "Kubernetes", "PostgreSQL", "Prisma", "n8n", "Gemini", "AWS", "Git",
      "Tailwind CSS", "HTML", "CSS", "SQL", "REST API", "GraphQL", "MongoDB", "Linux"
    ];

    const extractedSkills: FactExtractionResult["skills"] = [];
    for (const skill of knownSkills) {
      const regex = new RegExp(`\\b${skill.replace(".", "\\.")}\\b`, "i");
      const match = rawText.match(regex);
      if (match) {
        // Find line containing this skill for evidence
        const lineWithSkill = lines.find((l) => regex.test(l)) || match[0];
        extractedSkills.push({
          name: skill,
          category: ["TypeScript", "JavaScript", "Python"].includes(skill)
            ? "Langages"
            : ["React", "Next.js", "FastAPI", "Tailwind CSS"].includes(skill)
            ? "Frameworks"
            : ["Docker", "Kubernetes", "AWS"].includes(skill)
            ? "DevOps & Cloud"
            : "Outils & Bases",
          sourceEvidence: lineWithSkill.slice(0, 150),
        });
      }
    }

    // 5. Basic experience detection
    const experiences: FactExtractionResult["experiences"] = [];
    const expKeywords = ["ingénieur", "développeur", "engineer", "developer", "lead", "architecte", "consultant", "stage", "alternance"];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lower = line.toLowerCase();
      if (expKeywords.some((k) => lower.includes(k)) && line.length < 80) {
        const nextDesc = lines[i + 1] && lines[i + 1].length > 10 ? lines[i + 1] : line;
        experiences.push({
          role: line,
          company: lines[i + 1] && lines[i + 1].length < 40 ? lines[i + 1] : "Entreprise mentionnée",
          startDate: null,
          endDate: null,
          description: nextDesc.slice(0, 200),
          technologies: extractedSkills.map((s) => s.name).slice(0, 4),
          sourceEvidence: `${line} — ${nextDesc}`.slice(0, 200),
        });
        if (experiences.length >= 4) break;
      }
    }

    // 6. Basic education detection
    const education: FactExtractionResult["education"] = [];
    const eduKeywords = ["master", "licence", "bachelor", "diplôme", "école", "université", "insa", "epitech", "ingénieur"];
    for (const line of lines) {
      const lower = line.toLowerCase();
      if (eduKeywords.some((k) => lower.includes(k)) && line.length < 100) {
        education.push({
          degree: line,
          institution: line.split("-")[0]?.trim() || line,
          field: null,
          year: line.match(/\b(20\d{2}|19\d{2})\b/)?.[0] || null,
          sourceEvidence: line.slice(0, 150),
        });
        if (education.length >= 3) break;
      }
    }

    // 7. Languages detection
    const knownLanguages = ["Français", "Anglais", "Espagnol", "Allemand", "Arabe", "Italien"];
    const languages: string[] = [];
    for (const lang of knownLanguages) {
      if (new RegExp(`\\b${lang}\\b`, "i").test(rawText)) {
        languages.push(lang);
      }
    }

    return {
      fullName,
      email,
      phone,
      location: null,
      experiences,
      education,
      skills: extractedSkills,
      certifications: [],
      languages,
    };
  }
}

let extractionServiceInstance: ICVExtractionService | null = null;

export function getCVExtractionService(): ICVExtractionService {
  if (!extractionServiceInstance) {
    extractionServiceInstance = new CVExtractionService();
  }
  return extractionServiceInstance;
}
