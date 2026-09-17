-- AlterTable
ALTER TABLE "interviews" ADD COLUMN     "feedbackDueAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "interviews_status_feedbackDueAt_idx" ON "interviews"("status", "feedbackDueAt");
