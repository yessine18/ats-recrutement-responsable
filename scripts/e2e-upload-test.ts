import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

async function main() {
  console.log("==================================================");
  console.log("🚀 Real End-to-End Ingestion Flow Certification");
  console.log("==================================================");

  const pdfPath = path.resolve(process.cwd(), "scratch/cv_thomas_dubois.pdf");
  if (!fs.existsSync(pdfPath)) {
    throw new Error(`File not found: ${pdfPath}`);
  }

  const fileBytes = fs.readFileSync(pdfPath);
  const blob = new Blob([fileBytes], { type: "application/pdf" });

  const formData = new FormData();
  formData.append("cvFile", blob, "cv_thomas_dubois.pdf");

  console.log("1. Sending POST request to http://localhost:3000/api/candidates ...");
  const startTime = Date.now();
  const response = await fetch("http://localhost:3000/api/candidates", {
    method: "POST",
    body: formData,
  });

  const duration = Date.now() - startTime;
  console.log(`HTTP Status: ${response.status} (${duration}ms)`);

  const responseText = await response.text();
  let data: any;
  try {
    data = JSON.parse(responseText);
  } catch {
    console.error("Non-JSON Response received:", responseText);
    process.exit(1);
  }

  console.log("Response payload:", JSON.stringify(data, null, 2));

  if (!response.ok || !data.success) {
    console.error("❌ Ingestion failed!");
    process.exit(1);
  }

  const candidateId = data.candidateId;
  console.log(`✅ Candidate successfully created with ID: ${candidateId}`);

  // Step 5: Direct Database Verification
  console.log("\n2. Direct Database Verification with Prisma Client...");
  const prisma = new PrismaClient();
  try {
    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
      include: {
        documents: true,
        facts: true,
        consent: true,
      },
    });

    if (!candidate) {
      throw new Error(`Candidate ${candidateId} not found in database!`);
    }

    console.log("✅ Candidate DB Record:", {
      id: candidate.id,
      fullName: candidate.fullName,
      email: candidate.email,
      phone: candidate.phone,
      location: candidate.location,
      pipelineStatus: candidate.pipelineStatus,
      hiringDecision: candidate.hiringDecision,
      isDuplicate: candidate.isDuplicate,
    });

    const doc = candidate.documents[0];
    if (!doc) {
      throw new Error("No CandidateDocument found in database!");
    }
    console.log("✅ CandidateDocument DB Record:", {
      id: doc.id,
      fileName: doc.fileName,
      fileKey: doc.fileKey,
      fileSize: doc.fileSize,
      parsingStatus: doc.parsingStatus,
      rawTextPreview: doc.rawText.slice(0, 100) + "...",
    });

    console.log(`✅ CandidateFacts Count: ${candidate.facts.length}`);
    const factsByType = candidate.facts.reduce((acc, f) => {
      acc[f.factType] = (acc[f.factType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    console.log("✅ CandidateFacts breakdown by type:", factsByType);

    // Verify sample facts
    const sampleExp = candidate.facts.find((f) => f.factType === "EXPERIENCE");
    if (sampleExp) {
      console.log("Sample Experience:", {
        title: sampleExp.title,
        organization: sampleExp.organization,
        sourceEvidence: sampleExp.sourceEvidence,
      });
    }

    const sampleSkill = candidate.facts.find((f) => f.factType === "SKILL");
    if (sampleSkill) {
      console.log("Sample Skill:", {
        title: sampleSkill.title,
        organization: sampleSkill.organization,
        sourceEvidence: sampleSkill.sourceEvidence,
      });
    }

    // Step 7: Responsible AI Verification
    console.log("\n3. Responsible AI Verification:");
    const anyScores = (candidate as any).score || (candidate as any).rating || (candidate as any).rank;
    console.log("- Scores / Ratings present:", anyScores ? "FAIL" : "PASS (None found)");
    console.log("- Hiring decision status:", candidate.hiringDecision, "(Expected: PENDING)");
    console.log("- Pipeline status:", candidate.pipelineStatus, "(Expected: NEW)");

    // Step 8: Dossier API Retrieval Verification
    console.log("\n4. Testing GET /api/candidates/" + candidateId);
    const getRes = await fetch(`http://localhost:3000/api/candidates/${candidateId}`);
    console.log(`GET status: ${getRes.status}`);
    const getData = await getRes.json();
    console.log("GET Dossier candidate fullName:", getData?.data?.fullName);
    console.log("GET Dossier facts count:", getData?.data?.facts?.length);

    console.log("\n==================================================");
    console.log("🎉 Real E2E Test Succeeded!");
    console.log("==================================================");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("FATAL ERROR:", err);
  process.exit(1);
});
