"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

interface TopHeaderProps {
  candidateCount?: number;
  jobCount?: number;
  interviewCount?: number;
}

export function TopHeader({ candidateCount, jobCount, interviewCount }: TopHeaderProps) {
  const pathname = usePathname();

  const navLinks = [
    {
      label: "Tableau de bord",
      href: "/dashboard",
      active: pathname === "/dashboard" || pathname === "/",
    },
    {
      label: "Candidats",
      href: "/candidates",
      count: candidateCount,
      active: pathname.startsWith("/candidates"),
    },
    {
      label: "Offres d'emploi",
      href: "/jobs",
      count: jobCount,
      active: pathname.startsWith("/jobs"),
    },
    {
      label: "Entretiens",
      href: "/entretiens",
      count: interviewCount,
      active: pathname.startsWith("/entretiens") || pathname.startsWith("/interviews"),
    },
  ];

  return (
    <header className="sticky top-0 z-50 flex min-h-[90px] w-full items-center justify-between border-b border-white/6 bg-zen-ink/95 backdrop-blur-md px-6 lg:px-12 text-white select-none transition-all duration-300">
      {/* Brand Identity */}
      <div className="flex items-center gap-6">
        <Link href="/dashboard" className="flex items-center gap-3.5 group btn-press" aria-label="ZEN Group - Accueil">
          <Image
            src="/logo_zen_group.png"
            alt="ZEN Group"
            width={180}
            height={50}
            priority
            className="h-11 sm:h-12 w-auto object-contain transition-transform group-hover:scale-[1.02]"
          />
        </Link>
      </div>

      {/* Center & Right Navigation matching .site-header & .header-nav */}
      <nav className="flex items-center gap-6 lg:gap-8 font-sans text-sm">
        <div className="hidden md:flex items-center gap-7 lg:gap-9">
          {navLinks.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`pill-press flex items-center gap-1.5 transition-all ${
                item.active
                  ? "text-white font-bold opacity-100"
                  : "text-white/80 hover:text-white hover:opacity-100"
              }`}
            >
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span className="text-xs font-display font-bold text-zen-lime ml-0.5">
                  ({item.count})
                </span>
              )}
            </Link>
          ))}
        </div>

        {/* .nav-deadline Telemetry Block from ZEN site */}
        <div className="hidden sm:grid gap-0.5 pl-6 border-l border-white/15 text-left">
          <span className="text-[#91a09a] text-[9px] font-bold tracking-widest uppercase font-display">
            GOUVERNANCE IA
          </span>
          <strong className="text-zen-lime font-display font-extrabold text-[13px] tracking-wide">
            100% HUMAINE
          </strong>
        </div>

        {/* .nav-cta Button from ZEN site */}
        {pathname !== "/candidates" ? (
          <Link
            href="/candidates"
            className="btn-press flex items-center gap-2.5 px-4 py-2.5 border border-white/30 text-white font-sans font-bold text-xs uppercase tracking-wider hover:border-zen-lime hover:text-zen-lime hover:bg-white/5 transition-colors rounded-[2px] shadow-sm"
          >
            <span>Ingestion CV</span>
            <span className="text-zen-lime font-bold">↓</span>
          </Link>
        ) : (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-[2px] bg-zen-ink-2 border border-white/15 text-xs text-[#b8c1bd]">
            <span className="h-2 w-2 rounded-full bg-zen-lime animate-pulse" />
            <span className="font-display font-bold uppercase text-[11px] text-white">IA EN LIGNE</span>
          </div>
        )}
      </nav>
    </header>
  );
}
