import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "ATS de recrutement responsable",
  description: "Plateforme éthique de recrutement assistée par IA — Human-in-the-loop",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="max-w-7xl mx-auto flex h-14 items-center justify-between px-4 sm:px-6">
            <div className="flex items-center space-x-6">
              <Link href="/dashboard" className="flex items-center space-x-2 font-semibold tracking-tight text-slate-900">
                <span className="flex h-7 w-7 items-center justify-center rounded bg-slate-900 text-xs text-white">
                  ZEN
                </span>
                <span className="text-sm font-bold">ATS Responsable</span>
              </Link>
              <nav className="hidden md:flex items-center space-x-4 text-sm font-medium">
                <Link href="/dashboard" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Tableau de bord
                </Link>
                <Link href="/jobs" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Offres & Pipeline
                </Link>
                <Link href="/candidates" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Candidats
                </Link>
                <Link href="/settings/privacy" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Conformité & RGPD
                </Link>
              </nav>
            </div>
            <div className="flex items-center space-x-3">
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                IA Assistante • 100% Humain
              </span>
            </div>
          </div>
        </header>
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
          ATS de recrutement responsable — Décisions d&apos;embauche strictement humaines • Zéro score global
        </footer>
      </body>
    </html>
  );
}
