"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Calendar,
  ShieldCheck,
  Menu,
  X,
  Sparkles,
} from "lucide-react";

interface SidebarProps {
  candidateCount?: number;
  jobCount?: number;
}

export function Sidebar({ candidateCount, jobCount }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    {
      index: "01",
      label: "Tableau de bord",
      href: "/dashboard",
      icon: LayoutDashboard,
      active: pathname === "/dashboard" || pathname === "/",
    },
    {
      index: "02",
      label: "Candidats",
      href: "/candidates",
      icon: Users,
      badge: candidateCount !== undefined ? String(candidateCount) : undefined,
      active: pathname.startsWith("/candidates"),
    },
    {
      index: "03",
      label: "Offres d'emploi",
      href: "/jobs",
      icon: Briefcase,
      badge: jobCount !== undefined ? String(jobCount) : undefined,
      active: pathname.startsWith("/jobs"),
    },
    {
      index: "04",
      label: "Entretiens",
      href: "/entretiens",
      icon: Calendar,
      active: pathname.startsWith("/entretiens") || pathname.startsWith("/interviews"),
    },
    {
      index: "05",
      label: "Conformité RGPD",
      href: "/settings/privacy",
      icon: ShieldCheck,
      badge: "730 j",
      active: pathname.startsWith("/settings"),
      placeholder: true,
    },
  ];

  return (
    <>
      {/* Mobile Sticky Bar */}
      <div className="lg:hidden sticky top-[90px] z-40 flex items-center justify-between border-b border-white/12 bg-zen-ink px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <span className="font-display text-xs text-zen-lime font-extrabold uppercase tracking-wider">ZEN ATS</span>
          <span className="text-white/40">/</span>
          <span className="font-sans text-xs text-white font-semibold">
            {navItems.find((n) => n.active)?.label || "Navigation"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
          className="rounded-[2px] border border-white/20 p-1.5 text-white/80 hover:text-white hover:border-zen-lime transition-colors"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Architectural Sidebar Container */}
      <aside
        className={`fixed inset-y-[90px] left-0 z-40 flex w-64 flex-col border-r border-white/12 bg-zen-ink text-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:shadow-none"
        }`}
      >
        {/* Navigation Header Label */}
        <div className="px-5 pt-6 pb-3">
          <div className="flex items-center justify-between">
            <span className="font-display text-[10px] uppercase tracking-widest text-[#91a09a] font-bold">
              MODULES RH
            </span>
            <span className="font-display text-[11px] text-zen-lime font-extrabold">05</span>
          </div>
          <div className="h-[1px] w-full bg-white/10 mt-2.5" />
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.placeholder ? "#" : item.href}
                onClick={(e) => {
                  if (item.placeholder) {
                    e.preventDefault();
                  } else {
                    setMobileOpen(false);
                  }
                }}
                className={`group relative flex items-center justify-between px-3.5 py-3 rounded-[2px] text-xs font-sans transition-all ${
                  item.placeholder
                    ? "text-[#68716e] cursor-not-allowed hover:bg-transparent"
                    : item.active
                    ? "bg-zen-ink-2 text-white font-bold border-l-4 border-zen-lime"
                    : "text-[#b8c1bd] hover:text-white hover:bg-zen-ink-2/60"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-display text-xs font-extrabold ${
                      item.active ? "text-zen-lime" : "text-[#68716e] group-hover:text-[#91a09a]"
                    }`}
                  >
                    {item.index}
                  </span>
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      item.active ? "text-zen-lime" : "text-[#91a09a] group-hover:text-white"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-[2px] font-display font-bold ${
                      item.active
                        ? "bg-zen-lime text-zen-ink"
                        : item.placeholder
                        ? "border border-white/15 text-[#91a09a]"
                        : "bg-zen-ink-2 border border-white/15 text-zen-lime"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Responsible AI Assurance Box in #123d31 matching ZEN .submission-section */}
        <div className="p-3">
          <div className="rounded-[2px] border border-white/15 bg-[#123d31] p-4 space-y-2.5 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-zen-lime" />
                <span className="font-display text-[11px] uppercase tracking-wider font-extrabold text-white">
                  IA Éthique Active
                </span>
              </div>
              <span className="inline-block w-2 h-2 rounded-full bg-zen-lime animate-pulse" />
            </div>

            <p className="text-xs leading-relaxed text-[#cad2cf] font-sans m-0">
              Extraction factuelle stricte sans scoring. Chaque fait est prouvé par une citation verbatim.
            </p>

            <div className="pt-2.5 border-t border-white/15 flex items-center justify-between font-display text-[10px] uppercase tracking-wider text-[#91a09a]">
              <span>Gouvernance</span>
              <span className="text-zen-lime font-bold">100% Humaine</span>
            </div>
          </div>
        </div>

        {/* Recruiter Identity Footer */}
        <div className="border-t border-white/12 p-4 bg-zen-ink">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-[2px] bg-zen-ink-2 border border-white/15 font-display text-xs font-extrabold text-zen-lime shrink-0">
              RH
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-display text-xs font-bold text-white truncate">
                Recrutement ZEN
              </span>
              <span className="text-[10px] text-[#91a09a] truncate font-sans">
                Responsable Recrutement
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
