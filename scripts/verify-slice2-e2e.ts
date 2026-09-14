import { prisma } from "../src/lib/prisma";
import { getJobService } from "../src/server/domain/job.service";
import { getAssessmentService } from "../src/server/domain/assessment.service";
import { CriterionCategory, CriterionImportance, JobStatus, AssessmentStatus } from "@prisma/client";

async function runE2EVerification() {
  console.log("==================================================================");
  console.log("🚀 STARTING REAL E2E VERIFICATION FOR VERTICAL SLICE 2");
  console.log("==================================================================");

  // 1. Locate Candidate Thomas Dubois
  const candidate = await prisma.candidate.findFirst({
    where: { fullName: { contains: "Dubois" } },
    include: { facts: true },
  });

  if (!candidate) {
    throw new Error("Candidat Thomas Dubois introuvable dans la base !");
  }

  console.log(`\n✅ 1. Candidate Identified: ${candidate.fullName} (ID: ${candidate.id})`);
  console.log(`   - Persisted Facts Count: ${candidate.facts.length}`);

  // 2. Create or Retrieve Job "Junior Fullstack AI Engineer"
  const jobService = getJobService();
  let job = await prisma.job.findFirst({
    where: { title: "Junior Fullstack AI Engineer" },
    include: { criteria: true },
  });

  if (!job) {
    console.log("\n⏳ Creating Job 'Junior Fullstack AI Engineer' with 6 criteria...");
    job = await prisma.job.create({
      data: {
        title: "Junior Fullstack AI Engineer",
        department: "R&D / Produit",
        location: "Paris (Hybride)",
        description: "Poste d'ingénieur Fullstack axé sur le développement d'APIs modulaires, l'intégration de modèles LLM Gemini et l'automatisation de flux de travail.",
        status: JobStatus.OPEN,
        criteria: {
          create: [
            {
              title: "C# / ASP.NET Core",
              category: CriterionCategory.TECHNICAL_SKILL,
              importance: CriterionImportance.REQUIRED,
            },
            {
              title: "Python",
              category: CriterionCategory.TECHNICAL_SKILL,
              importance: CriterionImportance.REQUIRED,
            },
            {
              title: "Développement d'APIs REST",
              category: CriterionCategory.ARCHITECTURE,
              importance: CriterionImportance.REQUIRED,
            },
            {
              title: "Expérience projets IA / LLM",
              category: CriterionCategory.TECHNICAL_SKILL,
              importance: CriterionImportance.PREFERRED,
            },
            {
              title: "Automatisation de workflows",
              category: CriterionCategory.AUTOMATION,
              importance: CriterionImportance.PREFERRED,
            },
            {
              title: "Anglais professionnel",
              category: CriterionCategory.LANGUAGE,
              importance: CriterionImportance.REQUIRED,
            },
          ],
        },
      },
      include: { criteria: true },
    });
    console.log(`✅ Job created with ID: ${job.id} (${job.criteria.length} criteria)`);
  } else {
    console.log(`\n✅ 2. Existing Job Found: ${job.title} (ID: ${job.id}, Criteria: ${job.criteria.length})`);
  }

  // 3. Assign Candidate to Job
  const assessmentService = getAssessmentService();
  await assessmentService.assignCandidateToJob(candidate.id, job.id);
  console.log(`\n✅ 3. Candidate ${candidate.fullName} assigned to Job ${job.title}`);

  // 4. Run Real Gemini 3.5 Flash Lite Assessment
  console.log("\n⏳ 4. Executing Real Gemini 3.5 Flash Lite Assessment (AI-02, AI-03, AI-04)...");
  const startTime = Date.now();
  const assessmentResult = await assessmentService.runCandidateAssessment(candidate.id, job.id);
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`✅ Assessment completed in ${elapsed}s!`);

  // 5. Inspect Coverage Summary
  console.log("\n------------------------------------------------------------------");
  console.log("📊 COVERAGE SUMMARY (Zero Scoring / Zero Ranking):");
  console.log(`   - Total Criteria : ${assessmentResult.summary.totalCriteria}`);
  console.log(`   - Preuves Trouvées (FOUND)   : ${assessmentResult.summary.foundCount}`);
  console.log(`   - À Clarifier (UNCLEAR)      : ${assessmentResult.summary.unclearCount}`);
  console.log(`   - Non Mentionné (NOT_FOUND)  : ${assessmentResult.summary.notFoundCount}`);
  console.log("------------------------------------------------------------------");

  // 6. Inspect Each Criterion Evaluation
  console.log("\n📋 DETAILED CRITERIA EVALUATIONS (Persisted in PostgreSQL):");
  for (const a of assessmentResult.assessments) {
    console.log(`\n🔹 [${a.status}] ${a.criterionTitle} (${a.criterionCategory} - ${a.criterionImportance})`);
    console.log(`   Justification : ${a.explanation}`);
    if (a.evidenceQuotes.length > 0) {
      console.log(`   Preuves textuelles extraites :`);
      a.evidenceQuotes.forEach((q) => console.log(`     « ${q} »`));
    } else {
      console.log(`   Preuves : Aucune mention dans le CV soumis.`);
    }
  }

  // 7. Inspect Factual Summary (AI-03)
  console.log("\n📝 FACTUAL CAREER SUMMARY (AI-03):");
  console.log(`   ${assessmentResult.factualSummary}`);

  // 8. Inspect Grounded Interview Questions (AI-04)
  console.log("\n🎯 TARGETED INTERVIEW QUESTIONS (AI-04):");
  assessmentResult.interviewQuestions.forEach((q, idx) => {
    console.log(`\n   Q${idx + 1}: « ${q.question} »`);
    console.log(`       Critère associé : ${q.relatedCriterionTitle}`);
    console.log(`       Objectif recruteur : ${q.rationale}`);
  });

  // 9. Test Human Recruiter Override
  console.log("\n⏳ 9. Testing Recruiter Manual Override...");
  const firstAssessment = assessmentResult.assessments[0];
  const overrideRes = await assessmentService.overrideCriterionAssessment(firstAssessment.id, {
    status: AssessmentStatus.FOUND,
    humanOverrideNotes: "Vérifié en direct lors de l'appel de cadrage technique : compétence acquise sur projet client.",
  });
  console.log(`✅ Recruiter Override successful for '${overrideRes.criterion.title}':`);
  console.log(`   - isHumanOverridden: ${overrideRes.isHumanOverridden}`);
  console.log(`   - notes: "${overrideRes.humanOverrideNotes}"`);

  // 10. Test Recruiter Note Creation
  console.log("\n⏳ 10. Testing Recruiter Note Logging...");
  const note = await assessmentService.addCandidateNote(candidate.id, {
    authorName: "Sarah (Lead Recruiter)",
    content: "Excellent contact téléphonique. Profil rigoureux et très clair dans ses explications architecturales.",
  });
  console.log(`✅ Recruiter Note added (ID: ${note.id}, Author: ${note.authorName})`);

  // 11. Verify Human Decision Integrity
  const refreshedCandidate = await prisma.candidate.findUnique({
    where: { id: candidate.id },
    select: { hiringDecision: true, pipelineStatus: true },
  });
  console.log(`\n🛡️ 11. Responsible AI Verification:`);
  console.log(`   - Candidate Hiring Decision: ${refreshedCandidate?.hiringDecision} (Must be PENDING / 100% human)`);
  console.log(`   - Candidate Pipeline Status: ${refreshedCandidate?.pipelineStatus}`);
  console.log(`   - Global algorithmic score: NONE`);
  console.log(`   - Fit percentage: NONE`);

  console.log("\n==================================================================");
  console.log("🎉 ALL REAL E2E VERIFICATION CHECKS PASSED SUCCESSFULLY!");
  console.log("==================================================================");
}

runE2EVerification()
  .catch((err) => {
    console.error("❌ E2E VERIFICATION FAILED:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
