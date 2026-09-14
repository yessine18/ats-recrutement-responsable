import fs from "fs";
import path from "path";
import { getDocumentExtractorService } from "../src/services/parsing/extractor.service";

/**
 * Creates a valid, standard uncompressed PDF containing realistic candidate CV text.
 */
export function buildPdf(textLines: string[]): Buffer {
  // Build PDF content stream
  let streamContent = "BT\n/F1 11 Tf\n14 TL\n50 780 Td\n";
  for (const line of textLines) {
    // Escape parentheses and backslashes in PDF strings
    const escaped = line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    streamContent += `(${escaped}) '\n`;
  }
  streamContent += "ET";

  const streamLength = Buffer.byteLength(streamContent, "utf-8");

  const objects: string[] = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = "<< /Type /Pages /Kids [3 0 R] /Count 1 >>";
  objects[3] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>";
  objects[4] = `<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream`;
  objects[5] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";

  let body = "%PDF-1.4\n";
  const xrefOffsets: number[] = [0];

  for (let i = 1; i <= 5; i++) {
    xrefOffsets[i] = Buffer.byteLength(body, "utf-8");
    body += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefStart = Buffer.byteLength(body, "utf-8");
  body += "xref\n0 6\n";
  body += "0000000000 65535 f \n";
  for (let i = 1; i <= 5; i++) {
    const off = String(xrefOffsets[i]).padStart(10, "0");
    body += `${off} 00000 n \n`;
  }

  body += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(body, "utf-8");
}

async function main() {
  const cvLines = [
    "Thomas Dubois",
    "Email: thomas.dubois@example.fr | Tel: +33 6 12 34 56 78 | Localisation: Paris, France",
    "LinkedIn: linkedin.com/in/thomasdubois | GitHub: github.com/thomasdubois",
    "",
    "RESUME PROFESSIONNEL",
    "Ingenieur Fullstack & Automation avec 6 ans d'experience. Passionne par l'architecture cloud,",
    "l'automatisation des processus metiers et le developpement d'applications web scalables.",
    "",
    "EXPERIENCE PROFESSIONNELLE",
    "Senior Fullstack & Automation Engineer - Lead Developer",
    "Nexora Solutions, Paris (2022 - 2024)",
    "- Architecture et developpement d'une plateforme de gestion avec Next.js 14, TypeScript et PostgreSQL.",
    "- Conception et deploiement de 30+ workflows n8n orchestrant la facturation et les webhooks CRM.",
    "- Mise en place de pipelines CI/CD Docker et gestion de clusters cloud AWS.",
    "",
    "Developpeur Fullstack React & Node.js",
    "DevTech Labs, Lyon (2019 - 2022)",
    "- Developpement d'applications React performantes avec Tailwind CSS et Redux.",
    "- Conception d'APIs REST securisees en Node.js, Express et Prisma ORM.",
    "- Integration de passerelles de paiement Stripe et gestion de bases de donnees PostgreSQL.",
    "",
    "FORMATION",
    "Master Informatique & Genie Logiciel",
    "Universite Paris-Saclay (2019)",
    "- Specialisation architectures distribuees, bases de donnees et securite logicielle.",
    "",
    "COMPETENCES TECHNIQUES",
    "Langages: TypeScript, JavaScript, Python, SQL, HTML5, CSS3",
    "Frameworks: React, Next.js, Node.js, Express, Tailwind CSS, Fastify",
    "Bases de donnees & Outils: PostgreSQL, Prisma, Redis, Docker, Git, AWS",
    "Automatisation: n8n, Zapier, Webhooks, REST APIs",
    "",
    "PROJETS CLES",
    "Automation Flow Engine: Orchestrateur open source de micro-services base sur n8n et TypeScript.",
    "TalentBoard: Application Next.js d'analyse de competences avec PostgreSQL et Prisma.",
    "",
    "CERTIFICATIONS",
    "AWS Certified Solutions Architect - Associate (Amazon Web Services, 2023)",
    "",
    "LANGUES",
    "Francais (langue maternelle), Anglais (professionnel C1), Espagnol (notions B1)"
  ];

  const pdfBuffer = buildPdf(cvLines);
  const outDir = path.join(process.cwd(), "scratch");
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const outPath = path.join(outDir, "cv_thomas_dubois.pdf");
  fs.writeFileSync(outPath, pdfBuffer);
  console.log(`Generated test PDF CV at: ${outPath} (${pdfBuffer.length} bytes)`);

  // Verify extraction immediately
  const extractor = getDocumentExtractorService();
  const res = await extractor.extractText(pdfBuffer, "application/pdf", "cv_thomas_dubois.pdf");
  console.log("Extraction verified! Length:", res.text.length);
  console.log("Preview first 200 chars:\n", res.text.slice(0, 200));
}

if (process.argv[1]?.endsWith("create-sample-cv.ts")) {
  main().catch(console.error);
}
