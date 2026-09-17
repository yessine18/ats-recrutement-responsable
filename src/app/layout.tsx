import type { Metadata } from "next";
import Image from "next/image";
import { Manrope, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { TopHeader } from "@/components/layout/top-header";
import { prisma } from "@/lib/prisma";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ZEN Group — Recrutement Responsable",
  description: "Plateforme technique de recrutement éthique de ZEN Group : analyse factuelle par IA et gouvernance 100% humaine.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let candidateCount = 0;
  let jobCount = 0;
  let interviewCount = 0;
  try {
    const [candC, jobC, intC] = await Promise.all([
      prisma.candidate.count(),
      prisma.job.count(),
      prisma.interview.count(),
    ]);
    candidateCount = candC;
    jobCount = jobC;
    interviewCount = intC;
  } catch {
    candidateCount = 0;
    jobCount = 0;
    interviewCount = 0;
  }

  return (
    <html lang="fr" className={`${manrope.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen flex flex-col bg-zen-paper text-zen-ink antialiased">
        {/* Full-width ZEN Site Header (90px) */}
        <TopHeader candidateCount={candidateCount} jobCount={jobCount} interviewCount={interviewCount} />

        {/* Main Content Area: Edge-to-edge for seamless hero banners & expansive editorial layouts */}
        <main className="flex-1 w-full flex flex-col min-w-0">
          {children}
        </main>

        {/* Authentic ZEN Site Footer */}
        <footer className="w-full border-t border-white/6 bg-zen-ink py-10 px-6 sm:px-10 lg:px-12 text-white transition-colors">
          <div className="max-w-[1320px] mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs">
            <div className="flex items-center gap-4">
              <Image
                src="/logo_zen_group.png"
                alt="ZEN Group"
                width={130}
                height={36}
                className="h-8 w-auto object-contain opacity-90 hover:opacity-100 transition-opacity"
              />
              <div className="border-l border-white/15 pl-4">
                <p className="m-0 text-[#a2aba7] font-sans text-xs">
                  <strong className="text-white font-display">ZEN Group</strong> — Plateforme Recrutement Responsable
                </p>
                <p className="m-0 text-[11px] text-[#717b78] font-sans">
                  Technologie d&apos;évaluation factuelle & supervision humaine
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-[#91a09a] text-[11px] uppercase tracking-wider font-display font-bold">
              <span className="text-white">DÉCISION 100% HUMAINE</span>
              <span className="text-white/30">•</span>
              <span className="text-zen-lime">ZÉRO SCORE ALGORITHMIQUE</span>
              <span className="text-white/30">•</span>
              <span>IA FACTUELLE GEMINI</span>
            </div>

            <a
              href="https://groupzen.com.tn/"
              target="_blank"
              rel="noreferrer"
              className="text-white/90 hover:text-zen-lime transition-colors text-xs font-display font-bold flex items-center gap-1.5"
            >
              <span>groupzen.com.tn</span>
              <span className="text-zen-lime">↗</span>
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
