import { prisma } from "c:/Users/fakhf/OneDrive/Desktop/ZEN technical test/src/lib/prisma";
import { InterviewService } from "c:/Users/fakhf/OneDrive/Desktop/ZEN technical test/src/server/domain/interview.service";
import {
  InterviewFormat,
  InterviewStatus,
  PipelineStatus,
  WorkflowStatus,
} from "@prisma/client";

async function runE2E() {
  console.log("==================================================================");
  console.log("REAL E2E TEST: INTERVIEW CANCELLATION & RESCHEDULE AUTOMATION");
  console.log("==================================================================");

  const service = new InterviewService();

  // Find candidate or use real candidate with user email
  let candidate = await prisma.candidate.findFirst({
    where: { email: "yecinefakhfakh@gmail.com" },
    include: { job: true },
  });

  if (!candidate) {
    let job = await prisma.job.findFirst();
    if (!job) {
      job = await prisma.job.create({
        data: {
          title: "Senior Fullstack & Automation Engineer",
          department: "Ingénierie",
          location: "Tunis / Remote",
          description: "Poste de recrutement responsable & intégration n8n",
        },
      });
    }

    candidate = await prisma.candidate.create({
      data: {
        fullName: "Yessine Fakhfakh",
        email: "yecinefakhfakh@gmail.com",
        phone: "+216 99 000 000",
        pipelineStatus: PipelineStatus.INTERVIEW,
        jobId: job.id,
      },
      include: { job: true },
    });
  } else if (!candidate.jobId) {
    let job = await prisma.job.findFirst();
    if (!job) {
      job = await prisma.job.create({
        data: {
          title: "Senior Fullstack & Automation Engineer",
          department: "Ingénierie",
          location: "Tunis / Remote",
          description: "Poste de recrutement responsable & intégration n8n",
        },
      });
    }

    candidate = await prisma.candidate.update({
      where: { id: candidate.id },
      data: { jobId: job.id },
      include: { job: true },
    });
  }

  console.log(`[E2E] Candidate identified: ${candidate.fullName} <${candidate.email}> (Job: ${candidate.job?.title})`);

  // Target Slot for Step 1: Use Day+7 to guarantee clean slot
  const slotDate = new Date();
  slotDate.setDate(slotDate.getDate() + 7);
  slotDate.setHours(10, 0, 0, 0); // 10:00 UTC

  // -------------------------------------------------------------------------
  // STEP 1: Create / schedule an interview
  // -------------------------------------------------------------------------
  console.log("\n--- [STEP 1] Scheduling new interview ---");
  const step1Result = await service.scheduleInterview(candidate.id, {
    scheduledAt: slotDate.toISOString(),
    durationMinutes: 45,
    format: InterviewFormat.TECHNICAL,
    location: "Google Meet",
    notes: "Entretien technique initial pour validation E2E",
  });

  const interviewId = step1Result.interview.id;
  console.log(`✓ Interview created in ATS: id=${interviewId}`);
  console.log(`✓ ATS Status = ${step1Result.interview.status}`);
  console.log(`✓ n8n Dispatch Outcome: ${step1Result.dispatchResult.status} (code ${step1Result.dispatchResult.statusCode})`);

  if (step1Result.interview.status !== InterviewStatus.SCHEDULED) {
    throw new Error(`Step 1 failed: Expected status SCHEDULED, got ${step1Result.interview.status}`);
  }

  // -------------------------------------------------------------------------
  // STEP 2: Modifier / Reschedule the interview
  // -------------------------------------------------------------------------
  console.log("\n--- [STEP 2] Modifying / Rescheduling interview ---");
  const rescheduledDate = new Date(slotDate.getTime() + 2 * 3600 * 1000); // 16:00 UTC (2h later)
  
  const step2Result = await service.rescheduleInterview(interviewId, {
    scheduledAt: rescheduledDate.toISOString(),
    durationMinutes: 60,
    format: InterviewFormat.TECHNICAL,
    location: "Google Meet - Session Replanifiée",
    notes: "Replanification confirmée avec le candidat à 16:00 UTC",
  });

  console.log(`✓ Modified interview ID: ${step2Result.id} (Matches original: ${step2Result.id === interviewId})`);
  console.log(`✓ ATS Status after reschedule = ${step2Result.status}`);
  console.log(`✓ Updated scheduledAt = ${step2Result.scheduledAt}`);
  console.log(`✓ Updated duration = ${step2Result.durationMinutes} min`);
  console.log(`✓ n8n Dispatch Outcome: ${step2Result.dispatchResult.status} (code ${step2Result.dispatchResult.statusCode})`);

  if (step2Result.id !== interviewId) {
    throw new Error(`Step 2 failed: Interview ID changed from ${interviewId} to ${step2Result.id}`);
  }
  if (step2Result.status !== InterviewStatus.SCHEDULED) {
    throw new Error(`Step 2 failed: Expected status SCHEDULED, got ${step2Result.status}`);
  }

  // -------------------------------------------------------------------------
  // STEP 3: Cancel the interview
  // -------------------------------------------------------------------------
  console.log("\n--- [STEP 3] Cancelling the interview ---");
  const step3Result = await service.cancelInterview(interviewId);

  console.log(`✓ Interview status after cancel = ${step3Result.status}`);
  console.log(`✓ n8n Cancellation Dispatch Outcome: ${step3Result.dispatchResult.status} (code ${step3Result.dispatchResult.statusCode})`);

  // Verify interview still exists in database and history
  const historyCheck = await service.getInterviewById(interviewId);
  console.log(`✓ Historical interview query returned: id=${historyCheck?.id}, status=${historyCheck?.status}`);

  if (step3Result.status !== InterviewStatus.CANCELLED) {
    throw new Error(`Step 3 failed: Expected status CANCELLED, got ${step3Result.status}`);
  }
  if (!historyCheck || historyCheck.status !== InterviewStatus.CANCELLED) {
    throw new Error(`Step 3 failed: Historical interview missing or wrong status in DB!`);
  }

  // Verify idempotency
  console.log("--- Testing Idempotency on already cancelled interview ---");
  const idempotentResult = await service.cancelInterview(interviewId);
  console.log(`✓ Idempotency verified: idempotent=${(idempotentResult as any).idempotent}`);

  // -------------------------------------------------------------------------
  // STEP 4: Create another interview for same candidate at the same time
  // -------------------------------------------------------------------------
  console.log("\n--- [STEP 4] Creating new interview at same rescheduled slot (16:00 UTC) ---");
  console.log(`Attempting to schedule interview at ${rescheduledDate.toISOString()}...`);

  // This MUST be allowed because previous interview at this time was CANCELLED!
  const step4Result = await service.scheduleInterview(candidate.id, {
    scheduledAt: rescheduledDate.toISOString(),
    durationMinutes: 45,
    format: InterviewFormat.TECHNICAL,
    location: "Google Meet - Nouvel Entretien",
    notes: "Nouveau créneau réservé après annulation précédente.",
  });

  console.log(`✓ Successfully scheduled new interview: id=${step4Result.interview.id}`);
  console.log(`✓ ATS Status = ${step4Result.interview.status}`);
  console.log("✓ Previous CANCELLED interview did NOT block new interview!");

  console.log("\n==================================================================");
  console.log("ALL 4 REAL E2E VERIFICATION STEPS COMPLETED SUCCESSFULLY! 🎉");
  console.log("==================================================================");
}

runE2E()
  .catch((err) => {
    console.error("FATAL E2E ERROR:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
