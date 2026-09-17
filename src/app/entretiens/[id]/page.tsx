import { notFound } from "next/navigation";
import { interviewService } from "@/server/domain/interview.service";
import { InterviewDetailView } from "@/components/interviews/interview-detail-view";

export const dynamic = "force-dynamic";

interface InterviewDetailPageProps {
  params: {
    id: string;
  };
}

export default async function InterviewDetailPage({ params }: InterviewDetailPageProps) {
  const interview = await interviewService.getInterviewById(params.id);

  if (!interview) {
    notFound();
  }

  return <InterviewDetailView interview={interview} />;
}
