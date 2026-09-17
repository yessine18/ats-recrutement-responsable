import { NextRequest, NextResponse } from "next/server";
import { interviewService } from "@/server/domain/interview.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || undefined;
    const format = searchParams.get("format") || undefined;
    const search = searchParams.get("search") || undefined;

    const result = await interviewService.getAllInterviews({
      status,
      format,
      search,
    });

    return NextResponse.json({
      success: true,
      data: result.interviews,
      counts: result.counts,
    });
  } catch (err: any) {
    console.error("[API Error GET /api/interviews]:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Une erreur interne est survenue lors de la récupération des entretiens.",
      },
      { status: 500 }
    );
  }
}
