"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BugIcon,
  CheckIcon,
  GlobeIcon,
  type LucideIcon,
  PlayIcon,
  RadarIcon,
  ShieldCheckIcon,
  TargetIcon,
  WorkflowIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { authClient } from "@/lib/neon-auth-client";
import { cn } from "@/lib/utils";

type UserBrief = { name?: string; email?: string } | null;
type DomainBrief = { id: string; domain: string; status: string };

export default function DashboardPage() {
  const [user, setUser] = useState<UserBrief>(null);
  const [domains, setDomains] = useState<DomainBrief[] | null>(null);
  // Scans + findings aren't wired to the Neon backend yet. Show 0 for now.
  const scans = 0;
  const issues = 0;

  useEffect(() => {
    void (async () => {
      try {
        const { data } = await authClient.getSession();
        setUser(data?.user ? { name: data.user.name, email: data.user.email } : null);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const list = await api.listDomains();
        setDomains(list.map((d) => ({ id: String(d.id), domain: d.domain, status: d.status })));
      } catch {
        setDomains([]);
      }
    })();
  }, []);

  const firstName = (user?.name ?? user?.email?.split("@")[0] ?? "friend")
    .split(/[.\s_-]/)[0]
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());

  // Progress through the 3-step checklist
  const verifiedCount = domains?.filter((d) => d.status === "verified").length ?? 0;
  const didSignup = !!user;
  const didVerify = verifiedCount > 0;
  const didScan = scans > 0;
  const steps = [
    {
      done: didSignup,
      title: "Create your account",
      body: "You're in.",
      href: null as string | null,
      ctaLabel: null as string | null,
    },
    {
      done: didVerify,
      title: "Add a website you own",
      body: "Schnorr only scans sites you can prove are yours via a DNS record.",
      href: "/onboarding/domain",
      ctaLabel: "Add a website",
    },
    {
      done: didScan,
      title: "Run your first security scan",
      body: "Point Schnorr at a verified website. AI agents look for common vulnerabilities and tell you what they found.",
      href: "/function/tasks",
      ctaLabel: "Run a scan",
    },
  ];
  const nextStep = steps.find((s) => !s.done);
  const complete = steps.filter((s) => s.done).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 py-2 sm:py-4">
      {/* Mission header */}
      <header className="flex flex-col gap-5 rounded-2xl border bg-card/80 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            <span className="eyebrow">Mission control</span>
          </div>
          <h1 className="schnorr-display text-[34px] sm:text-[40px]">Good to see you, {firstName}.</h1>
          <p className="max-w-xl text-[14.5px] text-muted-foreground leading-relaxed">
            Schnorr finds security problems on websites you own — the way a hacker would, but safely.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild variant="outline" size="lg">
            <Link href="/dashboard/advanced" prefetch={false}>
              Advanced view
            </Link>
          </Button>
          <Button asChild size="lg" className="px-4">
            <Link href={nextStep?.href ?? "/function/tasks"} prefetch={false}>
              {nextStep?.ctaLabel ?? "New scan"}
              <ArrowRightIcon />
            </Link>
          </Button>
        </div>
      </header>

      {/* Telemetry strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric icon={GlobeIcon} label="Websites" value={verifiedCount} hint="verified" href="/domains" />
        <Metric icon={TargetIcon} label="Scans" value={scans} hint="all time" href="/function/tasks" />
        <Metric icon={BugIcon} label="Issues" value={issues} hint="to fix" href="/function/findings" />
        <div className="flex flex-col justify-between rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Setup</span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {complete}/{steps.length}
            </span>
          </div>
          <div className="mt-4 flex gap-1.5">
            {steps.map((s) => (
              <span
                key={s.title}
                className={cn("h-1.5 flex-1 rounded-full", s.done ? "bg-primary" : "bg-muted-foreground/20")}
              />
            ))}
          </div>
          <div className="mt-2.5 text-[12px] text-muted-foreground">
            {nextStep ? `Next: ${nextStep.title.toLowerCase()}` : "All steps complete"}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Launch checklist */}
        <section className="rounded-2xl border bg-card p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-semibold text-[17px] tracking-tight">Launch checklist</h2>
            <span className="eyebrow">
              {complete} of {steps.length} done
            </span>
          </div>
          <ol className="relative mt-6 space-y-1">
            {steps.map((s, i) => {
              const current = !s.done && nextStep?.title === s.title;
              return (
                <li key={s.title} className="relative flex gap-4 pb-5 last:pb-0">
                  {i < steps.length - 1 ? (
                    <span
                      aria-hidden
                      className={cn("absolute top-8 bottom-0 left-[15px] w-px", s.done ? "bg-primary/50" : "bg-border")}
                    />
                  ) : null}
                  <span
                    className={cn(
                      "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg border font-mono text-[12px]",
                      s.done && "border-primary/50 bg-primary text-primary-foreground",
                      current && "border-primary/60 bg-primary/12 text-primary",
                      !s.done && !current && "bg-muted text-muted-foreground",
                    )}
                  >
                    {s.done ? <CheckIcon className="size-4" /> : `0${i + 1}`}
                  </span>
                  <div
                    className={cn(
                      "min-w-0 flex-1 rounded-xl border border-transparent p-3 pt-1.5",
                      current && "border-border bg-accent/40",
                    )}
                  >
                    <div className={cn("font-medium text-[14px]", s.done && "text-muted-foreground")}>{s.title}</div>
                    <div className="mt-0.5 text-[13px] text-muted-foreground leading-snug">{s.body}</div>
                    {current && s.href ? (
                      <Button asChild size="sm" className="mt-3">
                        <Link href={s.href} prefetch={false}>
                          {s.ctaLabel ?? "Continue"}
                          <ArrowRightIcon />
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
          {!nextStep ? (
            <p className="mt-5 flex items-center gap-2 border-t pt-4 text-[13px] text-muted-foreground">
              <CheckIcon className="size-4 text-primary" />
              You're all set up. Start a new scan any time from Scans.
            </p>
          ) : null}
        </section>

        {/* Websites */}
        <section className="flex flex-col rounded-2xl border bg-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-semibold text-[17px] tracking-tight">Your websites</h2>
            <Link
              href="/domains"
              prefetch={false}
              className="group inline-flex items-center gap-1 text-[13px] text-muted-foreground transition hover:text-foreground"
            >
              Manage
              <ArrowRightIcon className="size-3.5 transition group-hover:translate-x-0.5" />
            </Link>
          </div>
          {domains && domains.length > 0 ? (
            <ul className="mt-5 space-y-2">
              {domains.map((d) => {
                const verified = d.status === "verified";
                return (
                  <li key={d.id} className="flex items-center gap-3 rounded-lg border bg-background/40 px-3 py-2.5">
                    <span
                      className={cn("size-2 shrink-0 rounded-full", verified ? "bg-success" : "bg-warning")}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{d.domain}</span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
                        verified
                          ? "border-success/30 bg-success/10 text-success"
                          : "border-warning/30 bg-warning/10 text-warning",
                      )}
                    >
                      {verified ? "ready" : "set up DNS record"}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center">
              <ShieldCheckIcon className="size-6 text-muted-foreground" />
              <p className="mt-3 font-medium text-[14px]">No websites yet</p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Schnorr only scans sites you can prove are yours via a DNS record.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href="/onboarding/domain" prefetch={false}>
                  Add a website
                </Link>
              </Button>
            </div>
          )}
        </section>
      </div>

      {/* How it works */}
      <section className="rounded-2xl border bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-semibold text-[17px] tracking-tight">What does this do?</h2>
          <span className="eyebrow">Safe by design</span>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <Explainer
            icon={ShieldCheckIcon}
            step="01"
            title="You prove ownership"
            body="Schnorr only runs against websites you've proven to own by publishing a small DNS record."
          />
          <Explainer
            icon={RadarIcon}
            step="02"
            title="Agents explore like a hacker"
            body="AI agents look for broken logins, leaky data, dangerous inputs and misconfigured servers."
          />
          <Explainer
            icon={WorkflowIcon}
            step="03"
            title="You get proof, not guesses"
            body="Findings come with the exact requests that prove them. You can stop a scan at any time."
          />
        </div>
      </section>

      {/* Help links */}
      <footer className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 pb-4 text-[13px] text-muted-foreground">
        <span className="font-medium text-foreground">Need a hand?</span>
        <a
          href="https://github.com/saalick/schnorr"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 transition hover:text-foreground"
        >
          Read the docs
          <ArrowUpRightIcon className="size-3" />
        </a>
        <Link
          href="/onboarding/domain"
          prefetch={false}
          className="inline-flex items-center gap-1 transition hover:text-foreground"
        >
          <PlayIcon className="size-3" />
          Walk through setup again
        </Link>
      </footer>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  hint,
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  hint: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="group flex flex-col rounded-xl border bg-card p-4 transition-colors hover:border-foreground/20"
    >
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        <Icon className="size-4 text-muted-foreground transition-colors group-hover:text-primary" />
      </div>
      <div className="mt-3 font-heading font-semibold text-[34px] leading-none tracking-tight tabular-nums">
        {value}
      </div>
      <div className="mt-1.5 text-[12px] text-muted-foreground">{hint}</div>
    </Link>
  );
}

function Explainer({ icon: Icon, step, title, body }: { icon: LucideIcon; step: string; title: string; body: string }) {
  return (
    <div className="rounded-xl border bg-background/40 p-4">
      <div className="flex items-center justify-between">
        <span className="flex size-8 items-center justify-center rounded-lg border bg-primary/10 text-primary">
          <Icon className="size-4" />
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">{step}</span>
      </div>
      <div className="mt-4 font-medium text-[14px]">{title}</div>
      <p className="mt-1 text-[13px] text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}
