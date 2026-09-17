import { NextRequest, NextResponse } from "next/server";
import { getJobService } from "@/server/domain/job.service";
import { getAuthenticatedActorEmail } from "@/server/domain/auth";
import { updateJobSchema } from "@/types/job";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const jobService = getJobService();
    const job = await jobService.getJobById(params.id);

    if (!job) {
      return NextResponse.json(
        { success: false, error: "Offre d'emploi introuvable." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: job });
  } catch (err: any) {
    console.error(`[API Error GET /api/jobs/${params.id}]:`, err);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération du poste." },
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
    const parsed = updateJobSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Données de mise à jour invalides.",
          details: parsed.error.format(),
        },
        { status: 400 }
      );
    }

    const actorEmail = getAuthenticatedActorEmail(request);

    const jobService = getJobService();
    const updated = await jobService.updateJob(params.id, parsed.data, actorEmail);

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    if (err.message && err.message.includes("introuvable")) {
      return NextResponse.json({ success: false, error: err.message }, { status: 404 });
    }
    console.error(`[API Error PATCH /api/jobs/${params.id}]:`, err);
    return NextResponse.json(
      { success: false, error: "Une erreur interne est survenue lors de la mise à jour de l'offre." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const actorEmail = getAuthenticatedActorEmail(request);

    const jobService = getJobService();
    await jobService.deleteJob(params.id, actorEmail);

    return NextResponse.json({
      success: true,
      message: "Offre d'emploi supprimée avec succès.",
      jobId: params.id,
    });
  } catch (err: any) {
    console.error(`[API Error DELETE /api/jobs/${params.id}]:`, err);
    if (err.code === "NOT_FOUND") {
      return NextResponse.json(
        { success: false, error: err.message || "Offre d'emploi introuvable." },
        { status: 404 }
      );
    }
    if (err.code === "JOB_HAS_CANDIDATES") {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Une erreur interne est survenue lors de la suppression de l'offre." },
      { status: 500 }
    );
  }
}

