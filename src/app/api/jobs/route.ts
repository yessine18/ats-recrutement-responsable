import { NextRequest, NextResponse } from "next/server";
import { getJobService } from "@/server/domain/job.service";
import { createJobSchema } from "@/types/job";
import { JobStatus } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const jobService = getJobService();
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status") as JobStatus | null;
    const status = statusParam && Object.values(JobStatus).includes(statusParam) ? statusParam : undefined;

    const jobs = await jobService.listJobs(status);
    return NextResponse.json({ success: true, data: jobs });
  } catch (err: any) {
    console.error("[API Error GET /api/jobs]:", err);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération des offres d'emploi." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createJobSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Données de l'offre invalides.",
          details: parsed.error.format(),
        },
        { status: 400 }
      );
    }

    const actorEmail =
      request.headers.get("x-recruiter-email") ||
      request.headers.get("x-actor-email") ||
      "recruiter@zen.com";

    const jobService = getJobService();
    const created = await jobService.createJob(parsed.data, actorEmail);

    return NextResponse.json(
      { success: true, data: created },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("[API Error POST /api/jobs]:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Erreur lors de la création de l'offre." },
      { status: 500 }
    );
  }
}
