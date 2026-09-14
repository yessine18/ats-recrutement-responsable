import { getCVExtractionService } from "../src/services/ai/cv-extraction.service";
import { getGeminiService } from "../src/services/ai/gemini.service";

async function main() {
  const gemini = getGeminiService();
  console.log("Gemini configured:", gemini.isConfigured());
  console.log("Gemini model:", gemini.getModelName());

  const sampleCvText = `
Julie Martin
Email: julie.martin@example.fr
Téléphone: +33 6 88 77 66 55
Localisation: Paris, France

Profil:
Ingénieure Logiciel Fullstack & Automatisation avec 5 ans d'expérience dans la conception de plateformes web SaaS et l'orchestration de workflows d'automatisation d'entreprise.

Expérience professionnelle:
Lead Développeuse Fullstack & Automation
TechCorp Paris (2022 - 2024)
Conception d'une architecture microservices avec Next.js, Node.js, TypeScript et Docker.
Automatisation des flux opérationnels métiers via n8n et synchronisation PostgreSQL.
Encadrement technique d'une équipe de 4 développeurs et mise en place de la CI/CD.

Développeuse Web & Intégration
InnovData (2019 - 2022)
Développement d'interfaces réactives avec React et Tailwind CSS.
Développement d'APIs REST et GraphQL sous PostgreSQL et Prisma ORM.

Formation:
Diplôme d'Ingénieur en Informatique
CentraleSupélec (2019)
Spécialisation Systèmes d'Information et Intelligence Logicielle.

Compétences techniques:
Langages: TypeScript, JavaScript, Python, SQL
Frameworks & Librairies: React, Next.js, FastAPI, Node.js, Tailwind CSS
Bases de données & DevOps: PostgreSQL, Prisma, Docker, Git, CI/CD
Automatisation: n8n, Webhooks, REST APIs

Certifications:
AWS Certified Developer - Associate (Amazon Web Services, 2023)

Langues:
Français (langue maternelle), Anglais (courant C1)
`;

  const extractor = getCVExtractionService();
  const startTime = Date.now();
  console.log("Sending extraction request to Gemini...");
  const result = await extractor.extractFacts(sampleCvText);
  const duration = Date.now() - startTime;

  console.log(`Extraction finished in ${duration}ms`);
  console.log("Extracted candidate name:", result.fullName);
  console.log("Extracted email:", result.email);
  console.log("Extracted phone:", result.phone);
  console.log("Extracted experiences count:", result.experiences.length);
  console.log("Extracted education count:", result.education.length);
  console.log("Extracted skills count:", result.skills.length);
  console.log("Extracted certifications count:", result.certifications.length);
  console.log("Extracted languages:", result.languages);

  // Print first experience with sourceEvidence
  if (result.experiences[0]) {
    console.log("\nFirst experience sample:", {
      role: result.experiences[0].role,
      company: result.experiences[0].company,
      technologies: result.experiences[0].technologies,
      sourceEvidence: result.experiences[0].sourceEvidence,
    });
  }

  // Print first skill with sourceEvidence
  if (result.skills[0]) {
    console.log("\nFirst skill sample:", {
      name: result.skills[0].name,
      category: result.skills[0].category,
      sourceEvidence: result.skills[0].sourceEvidence,
    });
  }
}

main().catch((err) => {
  console.error("FATAL ERROR in extraction test:", err);
  process.exit(1);
});
