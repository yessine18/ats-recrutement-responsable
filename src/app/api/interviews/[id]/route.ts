import { NextRequest, NextResponse } from "next/server";
import { interviewService } from "@/server/domain/interview.service";
import { updateInterviewSchema } from "@/types/interview";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const interview = await interviewService.getInterviewById(params.id);

    if (!interview) {
      return NextResponse.json(
        {
          success: false,
          error: `Entretien introuvable avec l'identifiant ${params.id}.`,
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: interview,
    });
  } catch (err: any) {
    console.error(`[API Error GET /api/interviews/${params.id}]:`, err);
    return NextResponse.json(
      {
        success: false,
        error: "Une erreur interne est survenue lors du chargement de l'entretien.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const parsed = updateInterviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Format de requête invalide.",
          details: parsed.error.format(),
        },
        { status: 400 }
      );
    }

    let responseData: any;

    if (parsed.data.status === "COMPLETED") {
      const completionResult = await interviewService.completeInterview(params.id);
      responseData = {
        id: completionResult.interview.id,
        status: completionResult.interview.status,
        completedAt: completionResult.interview.completedAt,
        feedbackDueAt: completionResult.interview.feedbackDueAt,
        dispatchResult: completionResult.dispatchResult,
        interview: completionResult.interview,
      };
    } else if (parsed.data.status === "CANCELLED") {
      const cancellationResult = await interviewService.cancelInterview(params.id);
      responseData = cancellationResult;
    } else if (
      parsed.data.scheduledAt !== undefined ||
      parsed.data.durationMinutes !== undefined ||
      parsed.data.format !== undefined ||
      parsed.data.location !== undefined ||
      parsed.data.notes !== undefined ||
      parsed.data.title !== undefined
    ) {
      const rescheduleResult = await interviewService.rescheduleInterview(
        params.id,
        parsed.data
      );
      responseData = rescheduleResult;
    } else if (parsed.data.status) {
      responseData = await interviewService.updateInterviewStatus(
        params.id,
        parsed.data.status
      );
    } else {
      return NextResponse.json(
        {
          success: false,
          error: "Aucune modification fournie.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: responseData,
    });
  } catch (err: any) {
    if (err.message && err.message.includes("introuvable")) {
      return NextResponse.json(
        {
          success: false,
          error: err.message,
        },
        { status: 404 }
      );
    }

    console.error(`[API Error PATCH /api/interviews/${params.id}]:`, err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Erreur lors de la mise à jour de l'entretien.",
      },
      { status: 400 }
    );
  }
}
