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
  Sparkles,
  Menu,
  X,
  UserCheck,
  ExternalLink,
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
      label: "Tableau de bord",
      href: "/dashboard",
      icon: LayoutDashboard,
      active: pathname === "/dashboard" || pathname === "/",
    },
    {
      label: "Candidats",
      href: "/candidates",
      icon: Users,
      badge: candidateCount !== undefined ? String(candidateCount) : undefined,
      active: pathname.startsWith("/candidates"),
    },
    {
      label: "Offres d'emploi",
      href: "/jobs",
      icon: Briefcase,
      badge: jobCount !== undefined ? String(jobCount) : undefined,
      active: pathname.startsWith("/jobs"),
      placeholder: false,
    },
    {
      label: "Entretiens",
      href: "/interviews",
      icon: Calendar,
      badge: "Bientôt",
      active: pathname.startsWith("/interviews"),
      placeholder: true,
    },
    {
      label: "Conformité & RGPD",
      href: "/settings/privacy",
      icon: ShieldCheck,
      badge: "RGPD",
      active: pathname.startsWith("/settings"),
      placeholder: true,
    },
  ];

  return (
    <>
      {/* Mobile Top Header Toggle */}
      <div className="lg:hidden sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 shadow-sm">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white shadow-sm">
            ZEN
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-slate-900">ATS Responsable</span>
            <span className="text-[10px] text-slate-500">Recrutement Éthique</span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:shadow-none"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center border-b border-slate-100 px-6">
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 group"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white shadow-sm group-hover:bg-slate-800 transition-colors">
              ZEN
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-slate-900">ATS Responsable</span>
              <span className="text-[10px] font-medium text-emerald-600">Human-in-the-loop</span>
            </div>
          </Link>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Navigation principale
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`group flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                  item.active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      item.active ? "text-white" : "text-slate-400 group-hover:text-slate-700"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      item.active
                        ? "bg-white/20 text-white"
                        : item.placeholder
                        ? "bg-slate-100 text-slate-500 border border-slate-200"
                        : "bg-slate-900/10 text-slate-900 font-bold"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Responsible AI Assurance Widget */}
        <div className="p-3">
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 space-y-2">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                <Sparkles className="h-3 w-3" />
              </span>
              <span className="text-xs font-semibold text-emerald-900">IA Éthique Active</span>
            </div>
            <p className="text-[11px] leading-relaxed text-emerald-800">
              Extraction factuelle par <strong>Gemini 3.5 Flash Lite</strong>. Zéro score global algorithmique.
            </p>
            <div className="pt-1 border-t border-emerald-200/50 flex items-center justify-between text-[10px] text-emerald-700">
              <span>Décisions 100% humaines</span>
              <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </div>
        </div>

        {/* Recruiter Workspace Profile */}
        <div className="border-t border-slate-100 p-3 bg-slate-50/50">
          <div className="flex items-center gap-3 rounded-lg p-2 text-left">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 shrink-0">
              RH
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-slate-900 truncate">ZEN Talent Acquisition</span>
              <span className="text-[10px] text-slate-500 truncate">recruitment@zen.com</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
