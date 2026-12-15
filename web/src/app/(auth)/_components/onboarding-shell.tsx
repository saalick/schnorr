"use client";

import type { ReactNode } from "react";

import Link from "next/link";

import { ArrowUpRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, label: "Account" },
  { id: 2, label: "Domain" },
  { id: 3, label: "Ready" },
] as const;

export function OnboardingShell({
  step,
  title,
  lede,
  children,
}: {
  step: 1 | 2 | 3;
  title: ReactNode;
  lede?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-background text-foreground">
      {/* Soft vertical gradient — the only ambient effect */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-foreground/[0.03] via-transparent to-foreground/[0.02] dark:from-white/[0.03] dark:to-white/[0.01]"
      />

      {/* Masthead */}
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-6 pt-7 lg:px-10 lg:pt-9">
        <Link href="/" aria-label="Hermite" className="inline-flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-wordmark.svg" alt="HERMITE" className="h-[18px] w-auto dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hermite-wordmark-white.png" alt="HERMITE" className="hidden h-[18px] w-auto dark:block" />
        </Link>
        <nav className="flex items-center gap-7 text-[13px] text-muted-foreground">
          <StepTicker current={step} />
          <Link href="/login" className="transition-colors hover:text-foreground">
            Sign in
          </Link>
          <a
            href="https://github.com/hermite-sec/hermite"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
          >
            Docs
            <ArrowUpRightIcon className="h-3 w-3" />
          </a>
        </nav>
      </header>

      {/* Centered body — no icon, no card border, just copy + fields */}
      <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-[420px] flex-col justify-center px-6 pb-10">
        <div className="mb-6 space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">{STEPS[step - 1].label}</p>
          <h1 className="hermite-display text-[36px] leading-[1.05] tracking-tight sm:text-[40px]">{title}</h1>
          {lede && <p className="max-w-sm pt-1 text-[13.5px] leading-relaxed text-muted-foreground">{lede}</p>}
        </div>

        {/* The form content sits directly on the page — no box */}
        {children}
      </main>
    </div>
  );
}

/** Thin step ticker in the top nav: "01 / 03" style, subtle. */
function StepTicker({ current }: { current: 1 | 2 | 3 }) {
  return (
    <div className="flex items-center gap-3 text-[13px]">
      <span className="font-mono tabular-nums text-foreground">{String(current).padStart(2, "0")}</span>
      <span className="h-px w-8 bg-foreground/15" />
      <span className="font-mono tabular-nums text-muted-foreground">{String(STEPS.length).padStart(2, "0")}</span>
    </div>
  );
}

// Re-export cn for callers that want to style compatible primitives
export { cn };
