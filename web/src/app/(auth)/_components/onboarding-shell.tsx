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

const TRUST = [
  { k: "Open-source", v: "AGPL-3.0" },
  { k: "Agents in", v: "Docker sandbox" },
  { k: "Evidence", v: "Every finding" },
  { k: "Scope", v: "DNS-verified" },
];

const QUOTE = {
  body: "Found fourteen real issues on our staging in under twenty minutes. The evidence trail made every patch a two-line PR.",
  author: "alex",
  role: "red-team lead",
};

export function OnboardingShell({
  step,
  eyebrow,
  title,
  lede,
  aside,
  children,
}: {
  step: 1 | 2 | 3;
  eyebrow: string;
  title: ReactNode;
  lede?: ReactNode;
  /** Optional block below the lede on the left panel (replaces the default quote). */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      {/* Dotted grid background — sits behind everything, pure B&W */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 1.5px)",
          backgroundSize: "28px 28px",
        }}
      />
      {/* Fade-out gradient at the bottom for depth */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-background to-transparent"
      />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-6 lg:px-12">
        {/* ── Masthead ───────────────────────────────────────────── */}
        <header className="flex items-center justify-between pt-8 lg:pt-10">
          <Link href="/" aria-label="Hermite" className="inline-flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-wordmark.svg" alt="HERMITE" className="h-6 w-auto dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hermite-wordmark-white.png" alt="HERMITE" className="hidden h-6 w-auto dark:block" />
          </Link>
          <nav className="flex items-center gap-6 text-muted-foreground text-xs uppercase tracking-wider">
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <a
              href="https://github.com/hermite-sec/hermite"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              Docs
              <ArrowUpRightIcon className="h-3 w-3" />
            </a>
          </nav>
        </header>

        {/* ── Stepper — full width, top ──────────────────────────── */}
        <div className="mt-10 border-b pb-4">
          <Stepper current={step} />
        </div>

        {/* ── Two-column body ────────────────────────────────────── */}
        <main className="grid flex-1 grid-cols-1 gap-x-14 gap-y-14 py-14 lg:grid-cols-5 lg:gap-x-20 lg:py-20">
          {/* LEFT — editorial column */}
          <section className="flex flex-col justify-between lg:col-span-3">
            <div className="space-y-10 lg:space-y-14">
              <div className="space-y-6">
                <p className="text-[11px] text-muted-foreground uppercase tracking-[0.25em]">{eyebrow}</p>
                <h1 className="hermite-display text-[64px] leading-[0.95] sm:text-[88px] lg:text-[104px]">{title}</h1>
                {lede && <p className="max-w-lg text-base text-muted-foreground leading-relaxed sm:text-lg">{lede}</p>}
              </div>

              {aside ?? (
                <blockquote className="max-w-xl border-l pl-6">
                  <p className="font-serif text-2xl text-foreground italic leading-snug">“{QUOTE.body}”</p>
                  <footer className="mt-4 text-muted-foreground text-xs uppercase tracking-wider">
                    — {QUOTE.author}, {QUOTE.role}
                  </footer>
                </blockquote>
              )}
            </div>

            {/* Trust strip */}
            <dl className="mt-14 grid max-w-2xl grid-cols-2 gap-x-10 gap-y-6 border-t pt-8 text-xs sm:grid-cols-4 lg:mt-20">
              {TRUST.map((t) => (
                <div key={t.k} className="space-y-1">
                  <dt className="text-muted-foreground uppercase tracking-wider">{t.k}</dt>
                  <dd className="font-medium">{t.v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* RIGHT — form column */}
          <section className="flex flex-col lg:col-span-2">
            <div className="rounded-lg border bg-card/30 p-6 backdrop-blur-sm sm:p-8">{children}</div>
          </section>
        </main>

        <footer className="border-t py-6 text-muted-foreground text-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p>© {new Date().getFullYear()} Hermite — autonomous pentesting console.</p>
            <p>Agents run in sandboxed Docker workers. Scope is DNS-verified. Never in chat.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}

function Stepper({ current }: { current: 1 | 2 | 3 }) {
  const pct = ((current - 1) / (STEPS.length - 1)) * 100;
  return (
    <nav className="space-y-3" aria-label="Onboarding progress">
      <ol className="flex items-center gap-4 text-[11px]">
        {STEPS.map((s, i) => {
          const done = s.id < current;
          const active = s.id === current;
          return (
            <li key={s.id} className="flex items-center gap-4">
              <div className="flex items-center gap-2.5">
                <span
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full border font-medium text-[11px] transition-colors",
                    done && "border-foreground bg-foreground text-background",
                    active && "border-foreground text-foreground",
                    !done && !active && "border-muted-foreground/30 text-muted-foreground",
                  )}
                >
                  {done ? <CheckIcon className="h-3 w-3" /> : s.id}
                </span>
                <span
                  className={cn(
                    "uppercase tracking-[0.18em]",
                    (done || active) && "text-foreground",
                    !done && !active && "text-muted-foreground",
                  )}
                >
                  {s.label}
                </span>
              </div>
              {i < STEPS.length - 1 && <span aria-hidden className="h-px w-10 bg-border" />}
            </li>
          );
        })}
      </ol>
      {/* Progress bar */}
      <div className="h-px w-full overflow-hidden bg-border">
        <div className="h-full bg-foreground transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </nav>
  );
}
