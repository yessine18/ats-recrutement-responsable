import React from "react";
import { getJobService } from "@/server/domain/job.service";
import { JobListView } from "@/components/jobs/job-list-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Offres d'emploi & Critères | ATS Recrutement Responsable",
  description: "Gestion des postes ouverts et définition des critères d'évaluation responsables.",
};

export default async function JobsPage() {
  const jobService = getJobService();
  const jobs = await jobService.listJobs();

  return <JobListView initialJobs={jobs} />;
}
