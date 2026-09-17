import { interviewService } from "@/server/domain/interview.service";
import { InterviewListView } from "@/components/interviews/interview-list-view";

export const dynamic = "force-dynamic";

export default async function EntretiensPage() {
  const result = await interviewService.getAllInterviews();

  return (
    <InterviewListView
      initialInterviews={result.interviews}
      initialCounts={result.counts}
    />
  );
}
