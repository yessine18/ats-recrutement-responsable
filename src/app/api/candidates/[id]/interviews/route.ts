import { NextRequest, NextResponse } from "next/server";
import { interviewService } from "@/server/domain/interview.service";
import { createInterviewSchema } from "@/types/interview";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const interviews = await interviewService.getCandidateInterviews(params.id);
    return NextResponse.json({ success: true, data: interviews });
  } catch (err: any) {
    console.error(`[API Error GET /api/candidates/${params.id}/interviews]:`, err);
    return NextResponse.json(
      { success: false, error: "Une erreur interne est survenue lors de la récupération des entretiens." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const parsed = createInterviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Données de planification d'entretien invalides.",
          details: parsed.error.format(),
        },
        { status: 400 }
      );
    }

    const result = await interviewService.scheduleInterview(params.id, parsed.data);

    return NextResponse.json(
      {
        success: true,
        data: result.interview,
        dispatch: result.dispatchResult,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error(`[API Error POST /api/candidates/${params.id}/interviews]:`, err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Erreur lors de la planification de l'entretien.",
      },
      { status: 400 }
    );
  }
}
