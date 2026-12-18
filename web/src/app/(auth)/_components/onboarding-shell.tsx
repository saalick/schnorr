"use client";

import type { ReactNode } from "react";

import Link from "next/link";

import { ArrowUpRightIcon, CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, label: "Account" },
  { id: 2, label: "Domain" },
  { id: 3, label: "Ready" },
] as const;

/** Shared field + primary-button styles for every auth/onboarding form. */
export const AUTH_INPUT_CLS = "h-10 rounded-md bg-background/60 px-3 text-[14px]";
export const AUTH_BUTTON_CLS = "h-10 w-full text-[13.5px] font-semibold";

export function OnboardingShell({
  step,
  eyebrow,
  title,
  lede,
  topRight,
  children,
}: {
  /** 1-3 to show the signup/domain/ready step rail. Omit for stepless pages (e.g. /login). */
  step?: 1 | 2 | 3;
  /** Overrides the default eyebrow (STEPS[step-1].label). */
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  /** Replaces the top-right "Sign in" link (e.g. on /login we want a "Create account" link instead). */
  topRight?: ReactNode;
  children: ReactNode;
}) {
  // The step rail already names the current step, so only show an explicit eyebrow.
  const computedEyebrow = eyebrow;
  const defaultTopRight = (
    <Link href="/login" className="transition-colors hover:text-foreground">
      Sign in
    </Link>
  );
  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <BrandPanel />

      <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between px-6 pt-6 lg:px-12 lg:pt-8">
          <Link href="/" aria-label="Schnorr" className="inline-flex items-center lg:invisible">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-wordmark.svg" alt="SCHNORR" className="h-4 w-auto dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-wordmark-white.svg" alt="SCHNORR" className="hidden h-4 w-auto dark:block" />
          </Link>
          <nav className="flex items-center gap-6 text-[13px] text-muted-foreground">
            {topRight ?? defaultTopRight}
            <a
              href="https://github.com/saalick/schnorr"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
            >
              Docs
              <ArrowUpRightIcon className="size-3" />
            </a>
          </nav>
        </header>

        <main className="fade-in slide-in-from-bottom-1 mx-auto flex w-full max-w-[420px] flex-1 animate-in flex-col justify-center px-6 py-10 duration-500">
          {step != null && <StepRail current={step} />}

          <div className="mb-7 space-y-2">
            {computedEyebrow && <p className="eyebrow text-primary">{computedEyebrow}</p>}
            <h1 className="schnorr-display text-[32px] sm:text-[36px]">{title}</h1>
            {lede && <p className="text-[14px] text-muted-foreground leading-relaxed">{lede}</p>}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}

/** Left-hand brand panel: dot-grid canvas, mark, and a mock live scan feed. Hidden below lg. */
function BrandPanel() {
  return (
    <aside className="console-canvas relative hidden overflow-hidden border-r bg-card lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -left-40 size-[520px] rounded-full bg-primary/10 blur-[140px]"
      />
      <Link href="/" aria-label="Schnorr" className="relative inline-flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-wordmark.svg" alt="SCHNORR" className="h-[18px] w-auto dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-wordmark-white.svg" alt="SCHNORR" className="hidden h-[18px] w-auto dark:block" />
      </Link>

      <div className="relative max-w-md space-y-8">
        <div className="space-y-3">
          <p className="eyebrow">Autonomous security testing</p>
          <p className="schnorr-display text-[34px] leading-[1.1]">
            Find what an attacker would — <span className="text-primary">before they do.</span>
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border bg-background/70 shadow-2xl shadow-black/20 backdrop-blur">
          <div className="flex items-center gap-2 border-b px-4 py-2.5">
            <span className="size-2 rounded-full bg-destructive/70" />
            <span className="size-2 rounded-full bg-warning/70" />
            <span className="size-2 rounded-full bg-success/70" />
            <span className="ml-2 font-mono text-[11px] text-muted-foreground">scan · example.com</span>
          </div>
          <ul className="space-y-2 p-4 font-mono text-[12px]">
            <FeedLine tone="muted" text="ownership verified via DNS TXT" />
            <FeedLine tone="muted" text="mapping 42 endpoints" />
            <FeedLine tone="warning" text="weak session cookie flags on /login" />
            <FeedLine tone="destructive" text="IDOR on /api/orders/{id} — confirmed" />
            <FeedLine tone="primary" text="report ready with reproducible evidence" />
          </ul>
        </div>
      </div>

      <p className="relative font-mono text-[11px] text-muted-foreground">
        Scans only run against domains you prove you own.
      </p>
    </aside>
  );
}

function FeedLine({ tone, text }: { tone: "muted" | "warning" | "destructive" | "primary"; text: string }) {
  return (
    <li className="flex items-start gap-2.5">
      <span
        className={cn(
          "mt-[5px] size-1.5 shrink-0 rounded-full",
          tone === "muted" && "bg-muted-foreground/50",
          tone === "warning" && "bg-warning",
          tone === "destructive" && "bg-destructive",
          tone === "primary" && "bg-primary",
        )}
      />
      <span className={cn(tone === "muted" ? "text-muted-foreground" : "text-foreground")}>{text}</span>
    </li>
  );
}

/** Three-segment progress rail for the signup → domain → ready flow. */
function StepRail({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="mb-8 grid grid-cols-3 gap-2">
      {STEPS.map((s) => {
        const done = s.id < current;
        const active = s.id === current;
        return (
          <li key={s.id} className="space-y-2">
            <span className={cn("block h-1 rounded-full", done || active ? "bg-primary" : "bg-muted")} />
            <span
              className={cn(
                "flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em]",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {done ? <CheckIcon className="size-3 text-primary" /> : `0${s.id}`}
              <span>{s.label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export { cn };
