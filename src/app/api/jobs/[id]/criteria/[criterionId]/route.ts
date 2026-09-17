import { NextRequest, NextResponse } from "next/server";
import { getJobService } from "@/server/domain/job.service";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string; criterionId: string } }
) {
  try {
    const jobService = getJobService();
    await jobService.deleteCriterion(params.id, params.criterionId);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error(`[API Error DELETE /api/jobs/${params.id}/criteria/${params.criterionId}]:`, err);
    return NextResponse.json(
      { success: false, error: "Une erreur interne est survenue lors de la suppression du critère." },
      { status: 500 }
    );
  }
}
