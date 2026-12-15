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
      {/* ── Ambient background ────────────────────────────── */}
      <AmbientBackdrop />

      {/* ── Masthead ──────────────────────────────────────── */}
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-6 pt-8 lg:px-10 lg:pt-10">
        <Link href="/" aria-label="Hermite" className="inline-flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-wordmark.svg" alt="HERMITE" className="h-[18px] w-auto dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hermite-wordmark-white.png" alt="HERMITE" className="hidden h-[18px] w-auto dark:block" />
        </Link>
        <nav className="flex items-center gap-6 text-[13px] text-muted-foreground">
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

      {/* ── Centered body ─────────────────────────────────── */}
      <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-md flex-col items-center justify-center px-6 py-6">
        {/* Hero (compact) */}
        <div className="mb-5 flex flex-col items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl bg-foreground/[0.04] p-2.5 ring-1 ring-inset ring-foreground/[0.08] backdrop-blur-xl dark:bg-white/[0.05] dark:ring-white/[0.1]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" className="h-full w-full dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hermite-symbol-white.png" alt="" className="hidden h-full w-full dark:block" />
          </div>

          <div className="space-y-1.5 text-center">
            <h1 className="hermite-display text-[32px] leading-[1.05] tracking-tight sm:text-[38px]">{title}</h1>
            {lede && <p className="mx-auto max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">{lede}</p>}
          </div>
        </div>

        {/* Glass form card */}
        <div className="w-full">
          <div
            className={cn(
              "relative overflow-hidden rounded-2xl p-5 sm:p-6",
              "border border-foreground/[0.06] bg-foreground/[0.02] shadow-sm",
              "dark:border-white/[0.08] dark:bg-white/[0.03] dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.05)]",
              "backdrop-blur-2xl backdrop-saturate-150",
            )}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground/10 to-transparent dark:via-white/20"
            />
            {children}
          </div>
        </div>

        <StepDots current={step} />
      </main>
    </div>
  );
}

/** Soft, blurred color blobs + grain for depth — pure black/white. */
function AmbientBackdrop() {
  return (
    <>
      {/* Top-left blob */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-foreground/[0.03] blur-3xl dark:bg-white/[0.06]"
      />
      {/* Bottom-right blob */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -right-40 h-[520px] w-[520px] rounded-full bg-foreground/[0.03] blur-3xl dark:bg-white/[0.04]"
      />
      {/* Very faint dot grid for texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 1.5px)",
          backgroundSize: "32px 32px",
        }}
      />
    </>
  );
}

function StepDots({ current }: { current: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Onboarding progress" className="mt-6 flex items-center gap-3">
      {STEPS.map((s) => {
        const active = s.id === current;
        const done = s.id < current;
        return (
          <div key={s.id} className="flex items-center gap-2">
            <span
              aria-current={active ? "step" : undefined}
              className={cn(
                "transition-all duration-300",
                active
                  ? "h-1.5 w-8 rounded-full bg-foreground"
                  : done
                    ? "size-1.5 rounded-full bg-foreground/60"
                    : "size-1.5 rounded-full bg-foreground/15",
              )}
            />
            {active && <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{s.label}</span>}
          </div>
        );
      })}
    </nav>
  );
}
