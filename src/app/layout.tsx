import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/layout/sidebar";
import { TopHeader } from "@/components/layout/top-header";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "ATS de recrutement responsable",
  description: "Plateforme éthique de recrutement assistée par IA — Human-in-the-loop",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let candidateCount = 0;
  let jobCount = 0;
  try {
    const [candC, jobC] = await Promise.all([
      prisma.candidate.count(),
      prisma.job.count(),
    ]);
    candidateCount = candC;
    jobCount = jobC;
  } catch {
    candidateCount = 0;
    jobCount = 0;
  }

  return (
    <html lang="fr">
      <body className="min-h-screen flex bg-slate-50 text-slate-900 antialiased">
        {/* Desktop & Mobile Sidebar */}
        <Sidebar candidateCount={candidateCount} jobCount={jobCount} />

        {/* Main Application Container */}
        <div className="flex-1 flex flex-col min-w-0">
          <TopHeader />
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </main>
          <footer className="border-t border-slate-200 bg-white py-3.5 px-6 text-center text-xs text-slate-500">
            ATS de recrutement responsable — Décisions d&apos;embauche strictement humaines • Zéro score global
          </footer>
        </div>
      </body>
    </html>
  );
}
