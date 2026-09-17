import { prisma } from "@/lib/prisma";
import { CandidateListView, CandidateListItem } from "@/components/candidates/candidate-list-view";

export const dynamic = "force-dynamic";

export default async function CandidatesPage() {
  const candidates = await prisma.candidate.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          department: true,
        },
      },
      documents: {
        select: {
          id: true,
          fileName: true,
          parsingStatus: true,
          fileKey: true,
        },
      },
      _count: {
        select: {
          facts: true,
        },
      },
    },
  });

  const formattedCandidates: CandidateListItem[] = candidates.map((c) => ({
    id: c.id,
    fullName: c.fullName,
    email: c.email,
    phone: c.phone,
    location: c.location,
    jobId: c.job?.id || null,
    jobTitle: c.job?.title || null,
    jobDepartment: c.job?.department || null,
    pipelineStatus: c.pipelineStatus,
    isDuplicate: c.isDuplicate,
    duplicateOfId: c.duplicateOfId,
    factCount: c._count.facts,
    document: c.documents[0]
      ? {
          fileName: c.documents[0].fileName,
          parsingStatus: c.documents[0].parsingStatus,
          downloadUrl: `/api/documents/${c.documents[0].fileKey}`,
        }
      : null,
    createdAt: c.createdAt.toISOString(),
  }));

  return <CandidateListView initialCandidates={formattedCandidates} />;
}
