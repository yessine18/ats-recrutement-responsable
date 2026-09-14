"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Sparkles, ShieldCheck, UploadCloud } from "lucide-react";

export function TopHeader() {
  const pathname = usePathname();

  const getBreadcrumb = () => {
    if (pathname === "/dashboard" || pathname === "/") {
      return [{ label: "Tableau de bord", href: "/dashboard" }];
    }
    if (pathname === "/candidates") {
      return [{ label: "Candidats", href: "/candidates" }];
    }
    if (pathname.startsWith("/candidates/")) {
      return [
        { label: "Candidats", href: "/candidates" },
        { label: "Dossier Candidat", href: pathname },
      ];
    }
    if (pathname.startsWith("/jobs")) {
      return [{ label: "Offres d'emploi", href: "/jobs" }];
    }
    if (pathname.startsWith("/settings")) {
      return [{ label: "Conformité & RGPD", href: "/settings/privacy" }];
    }
    return [{ label: "Espace Recrutement", href: "/dashboard" }];
  };

  const breadcrumbs = getBreadcrumb();

  return (
    <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-6 backdrop-blur-md">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Fil d'Ariane" className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/dashboard" className="hover:text-slate-900 transition-colors font-medium">
          ZEN ATS
        </Link>
        {breadcrumbs.map((crumb, idx) => (
          <React.Fragment key={crumb.label}>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span
              className={
                idx === breadcrumbs.length - 1
                  ? "font-semibold text-slate-900"
                  : "hover:text-slate-900 transition-colors"
              }
            >
              {crumb.label}
            </span>
          </React.Fragment>
        ))}
      </nav>

      {/* Right Header Status & Action Indicators */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] text-slate-600 font-medium">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>Gemini 3.5 Flash Lite</span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] text-emerald-800 font-semibold">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Contrôle 100% Humain</span>
        </div>

        {pathname !== "/candidates" && (
          <Link
            href="/candidates"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            <span>Ingestion CV</span>
          </Link>
        )}
      </div>
    </header>
  );
}
