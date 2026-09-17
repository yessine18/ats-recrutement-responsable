import { IGeminiService, getGeminiService } from "./gemini.service";
import {
  criteriaAssessmentResultSchema,
  CriteriaAssessmentResult,
  interviewQuestionsResultSchema,
  InterviewQuestionsResult,
  factualSummaryResultSchema,
} from "@/types/assessment";
import { CriterionCategory, CriterionImportance } from "@prisma/client";

export interface CandidateFactSummary {
  id: string;
  factType: string;
  title: string;
  organization?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
  sourceEvidence: string;
}

export interface JobCriterionSummary {
  id: string;
  title: string;
  category: CriterionCategory;
  importance: CriterionImportance;
}

export class CriteriaAssessmentService {
  constructor(private readonly geminiService: IGeminiService = getGeminiService()) {}

  /**
   * AI-02: Evaluates candidate structured facts against job criteria.
   * Strictly outputs FOUND, NOT_FOUND, or UNCLEAR with verbatim source evidence.
   */
  async analyzeCriteria(
    facts: CandidateFactSummary[],
    criteria: JobCriterionSummary[]
  ): Promise<CriteriaAssessmentResult> {
    if (!criteria || criteria.length === 0) {
      return { evaluations: [] };
    }

    if (!facts || facts.length === 0) {
      // If no candidate facts exist, every criterion is factually NOT_FOUND without calling AI
      return {
        evaluations: criteria.map((c) => ({
          criterionId: c.id,
          status: "NOT_FOUND" as const,
          explanation: "Aucun fait extrait disponible dans le dossier du candidat pour évaluer ce critère.",
          evidenceQuotes: [],
        })),
      };
    }

    const systemInstruction = `Tu es un assistant d'analyse factuelle pour un ATS de recrutement responsable et éthique.
Ta mission est d'analyser EXCLUSIVEMENT les faits professionnels extraits du CV d'un candidat face à une liste de critères d'un poste.

RÈGLES ÉTHIQUES ET RESPONSABLES ABSOLUES :
1. ZERO SCORE, ZERO RATING, ZERO POURCENTAGE : Ne produis aucun score global ni pourcentage d'adéquation.
2. PAS DE DÉCISION D'EMBAUCHE : Tu n'es pas un recruteur. Tu n'acceptes ni ne rejettes aucun candidat.
3. STRICTE SÉMANTIQUE DES STATUTS :
   - "FOUND" : Le fait extrait apporte une preuve documentaire directe, explicite et vérifiable. Cite textuellement la preuve dans "evidenceQuotes".
   - "NOT_FOUND" : Aucune mention de ce critère dans les faits extraits.
     ATTENTION : "NOT_FOUND" signifie UNIQUEMENT "Preuve non trouvée dans le CV soumis". Cela ne signifie PAS que le candidat ne possède pas cette compétence. Ne pénalise jamais le candidat.
   - "UNCLEAR" : La mention est ambiguë, partielle, ou suggère une proximité sans certitude suffisante. À clarifier en entretien.
4. AUCUNE INFÉRENCE DE CARACTÉRISTIQUES PROTÉGÉES : N'infère jamais le genre, l'âge, l'origine, la religion, la situation de famille, le handicap ou toute donnée personnelle sensible.
5. TRAÇABILITÉ DES CITATIONS : Dans "evidenceQuotes", cite mot à mot les passages des faits extraits. N'invente aucun mot.

FORMAT DE RÉPONSE JSON STRICT :
{
  "evaluations": [
    {
      "criterionId": "<ID exact du critère>",
      "status": "FOUND" | "NOT_FOUND" | "UNCLEAR",
      "explanation": "<Explication factuelle et neutre>",
      "evidenceQuotes": ["<Citation verbatim extraite>", ...]
    }
  ]
}`;

    const prompt = `Voici la liste des critères exigés pour le poste :
${JSON.stringify(
  criteria.map((c) => ({
    id: c.id,
    titre: c.title,
    categorie: c.category,
    importance: c.importance,
  })),
  null,
  2
)}

Voici les faits extraits vérifiés du candidat :
${JSON.stringify(
  facts.map((f) => ({
    id: f.id,
    type: f.factType,
    intitule: f.title,
    organisme: f.organization,
    dates: `${f.startDate || ""} - ${f.endDate || ""}`.trim(),
    description: f.description,
    sourceEvidence: f.sourceEvidence,
  })),
  null,
  2
)}

Évalue chaque critère de la liste face aux faits ci-dessus. Veille à ce que chaque critère soit présent dans le tableau "evaluations".`;

    const rawResponse = await this.geminiService.generateStructuredJson<unknown>(prompt, systemInstruction);
    const parsed = criteriaAssessmentResultSchema.parse(rawResponse);

    // Defensive check: ensure every input criterion has an evaluation entry
    const evaluatedIds = new Set(parsed.evaluations.map((e) => e.criterionId));
    for (const c of criteria) {
      if (!evaluatedIds.has(c.id)) {
        parsed.evaluations.push({
          criterionId: c.id,
          status: "NOT_FOUND",
          explanation: "Preuve documentaire non trouvée dans les faits extraits du CV.",
          evidenceQuotes: [],
        });
      }
    }

    return parsed;
  }

  /**
   * AI-03: Generates an objective, non-evaluative 3-4 sentence career summary.
   */
  async generateFactualSummary(facts: CandidateFactSummary[]): Promise<string> {
    if (!facts || facts.length === 0) {
      return "Aucun fait extrait disponible pour synthétiser le parcours.";
    }

    const systemInstruction = `Tu es un assistant de synthèse factuelle pour un ATS responsable.
Ta tâche est de rédiger une synthèse neutre et factuelle en 3 ou 4 phrases du parcours du candidat.
RÈGLES :
- Strictement factuel : mentionne les postes occupés, les formations et les technologies mentionnées.
- ZERO adjectif laudatif ou péjoratif (pas de 'brillant', 'expert reconnu', 'faible', 'lacunaire').
- ZERO score ou jugement de valeur.
- Rédige en français professionnel et sobre.

FORMAT DE RÉPONSE JSON :
{
  "summary": "<texte de la synthèse en 3-4 phrases>"
}`;

    const prompt = `Voici les faits professionnels extraits du CV :
${JSON.stringify(
  facts.map((f) => ({
    type: f.factType,
    titre: f.title,
    organisme: f.organization,
    description: f.description,
  })),
  null,
  2
)}

Rédige la synthèse factuelle selon les consignes.`;

    const raw = await this.geminiService.generateStructuredJson<unknown>(prompt, systemInstruction);
    const parsed = factualSummaryResultSchema.parse(raw);
    return parsed.summary;
  }

  /**
   * AI-04: Formulates 4-6 targeted, grounded interview questions
   * focused on UNCLEAR / NOT_FOUND criteria and key technical verification.
   */
  async generateInterviewQuestions(
    evaluations: CriteriaAssessmentResult["evaluations"],
    criteria: JobCriterionSummary[]
  ): Promise<InterviewQuestionsResult> {
    const criterionMap = new Map(criteria.map((c) => [c.id, c]));

    const systemInstruction = `Tu es un assistant spécialisé dans la préparation d'entretiens d'embauche structurés et éthiques.
Ta mission est de proposer entre 4 et 6 questions d'entretien pertinentes, professionnelles et ciblées pour le recruteur.

RÈGLES D'ÉTHIQUE ET DE PERTINENCE :
1. CIBLAGE : Priorise les critères dont le statut est "UNCLEAR" (ambiguïté à lever) ou "NOT_FOUND" (vérifier si le candidat a une expérience non mentionnée dans le CV), ainsi que les compétences techniques "REQUIRED" importantes.
2. QUESTIONS OUVERTES ET SITUATIONNELLES : Formule des questions de type STAR ou basées sur des cas pratiques vécus ("Pouvez-vous décrire un projet où...", "Comment avez-vous abordé...").
3. PAS DE QUESTIONS PERSONNELLES OU SENSIBLES : Ne pose AUCUNE question sur la vie privée, l'âge, la famille, la santé, les croyances ou la personnalité abstraite.
4. CLARTÉ DE LA RATIONALE : Pour chaque question, explique brièvement au recruteur en quoi elle permet de clarifier le critère associé.

FORMAT JSON ATTENDU :
{
  "questions": [
    {
      "question": "<Question formulée>",
      "relatedCriterionId": "<ID du critère associé>",
      "relatedCriterionTitle": "<Titre du critère associé>",
      "rationale": "<Raisonnement recruteur justifiant la question>"
    }
  ]
}`;

    const prompt = `Voici l'analyse des critères réalisée pour ce candidat :
${JSON.stringify(
  evaluations.map((e) => {
    const crit = criterionMap.get(e.criterionId);
    return {
      criterionId: e.criterionId,
      titre: crit?.title || "Critère",
      categorie: crit?.category,
      importance: crit?.importance,
      statut: e.status,
      explication: e.explanation,
    };
  }),
  null,
  2
)}

Génère entre 4 et 6 questions d'entretien ciblées selon les consignes strictes.`;

    const raw = await this.geminiService.generateStructuredJson<unknown>(prompt, systemInstruction);
    return interviewQuestionsResultSchema.parse(raw);
  }
}

let serviceInstance: CriteriaAssessmentService | null = null;

export function getCriteriaAssessmentService(): CriteriaAssessmentService {
  if (!serviceInstance) {
    serviceInstance = new CriteriaAssessmentService();
  }
  return serviceInstance;
}
