import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").trim();

    if (!query) {
      return NextResponse.json({
        success: true,
        data: {
          candidates: [],
          jobs: [],
        },
      });
    }

    const [candidates, jobs] = await Promise.all([
      prisma.candidate.findMany({
        where: {
          OR: [
            { fullName: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { phone: { contains: query, mode: "insensitive" } },
            { location: { contains: query, mode: "insensitive" } },
            { job: { title: { contains: query, mode: "insensitive" } } },
          ],
        },
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          job: {
            select: {
              id: true,
              title: true,
              department: true,
            },
          },
        },
      }),
      prisma.job.findMany({
        where: {
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { department: { contains: query, mode: "insensitive" } },
            { location: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
          ],
        },
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: {
              candidates: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        candidates: candidates.map((c) => ({
          id: c.id,
          fullName: c.fullName,
          email: c.email,
          location: c.location,
          pipelineStatus: c.pipelineStatus,
          jobId: c.job?.id || null,
          jobTitle: c.job?.title || null,
          jobDepartment: c.job?.department || null,
        })),
        jobs: jobs.map((j) => ({
          id: j.id,
          title: j.title,
          department: j.department,
          location: j.location,
          status: j.status,
          candidateCount: j._count.candidates,
        })),
      },
    });
  } catch (err: any) {
    console.error("[API Error GET /api/search]:", err);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la recherche." },
      { status: 500 }
    );
  }
}
