-- AlterEnum
ALTER TYPE "WorkflowType" ADD VALUE 'INTERVIEW_COMPLETED';

-- AlterTable
ALTER TABLE "interviews" ADD COLUMN     "completedAt" TIMESTAMP(3);
