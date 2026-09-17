import { prisma } from "../src/lib/prisma";

async function main() {
  const interviews = await prisma.interview.findMany({
    where: { candidate: { email: "yecinefakhfakh@gmail.com" } },
    select: {
      id: true,
      status: true,
      scheduledAt: true,
      durationMinutes: true,
      createdAt: true,
    },
    orderBy: { scheduledAt: "desc" },
  });
  console.log("Found", interviews.length, "interviews:");
  console.log(JSON.stringify(interviews, null, 2));

  const events = await prisma.workflowEvent.findMany({
    where: { candidate: { email: "yecinefakhfakh@gmail.com" } },
    select: {
      id: true,
      workflowType: true,
      status: true,
      payload: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  console.log("Latest 5 workflow events:");
  console.log(JSON.stringify(events, null, 2));
}

main().finally(() => prisma.$disconnect());
