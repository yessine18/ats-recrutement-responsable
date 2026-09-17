import { NextRequest, NextResponse } from "next/server";
import { getJobService } from "@/server/domain/job.service";
import { createCriterionSchema } from "@/types/job";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const parsed = createCriterionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Données du critère invalides.",
          details: parsed.error.format(),
        },
        { status: 400 }
      );
    }

    const jobService = getJobService();
    const criterion = await jobService.addCriterion(params.id, parsed.data);

    return NextResponse.json(
      { success: true, data: criterion },
      { status: 201 }
    );
  } catch (err: any) {
    console.error(`[API Error POST /api/jobs/${params.id}/criteria]:`, err);
    return NextResponse.json(
      { success: false, error: "Une erreur interne est survenue lors de l'ajout du critère." },
      { status: 500 }
    );
  }
}
