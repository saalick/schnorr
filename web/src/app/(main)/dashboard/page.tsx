"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import {
  ArrowRightIcon,
  BugIcon,
  CheckCircle2Icon,
  CircleDashedIcon,
  GlobeIcon,
  PlusIcon,
  TargetIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { authClient } from "@/lib/neon-auth-client";
import { cn } from "@/lib/utils";

type DomainsSummary = {
  verified: number;
  pending: number;
  items: Array<{ id: string; domain: string; status: string }>;
};

type DashUser = { name?: string; email?: string } | null;

export default function DashboardPage() {
  const [user, setUser] = useState<DashUser>(null);
  const [domains, setDomains] = useState<DomainsSummary | null>(null);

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
        const verified = list.filter((d) => d.status === "verified").length;
        const pending = list.filter((d) => d.status === "pending").length;
        setDomains({
          verified,
          pending,
          items: list.map((d) => ({ id: String(d.id), domain: d.domain, status: d.status })),
        });
      } catch {
        setDomains({ verified: 0, pending: 0, items: [] });
      }
    })();
  }, []);

  const firstName = user?.name?.split(" ")[0] ?? user?.name ?? user?.email?.split("@")[0] ?? "you";
  const date = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 px-6 py-10 sm:py-14">
      {/* Masthead */}
      <header className="space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">{date}</p>
        <h1 className="hermite-display text-[40px] leading-[1.05] tracking-tight sm:text-[48px]">
          Welcome, {firstName}.
        </h1>
        <p className="max-w-lg text-[14px] leading-relaxed text-muted-foreground">
          Hermite scans the domains you own and reports vulnerabilities with proof. Here's where you stand.
        </p>
      </header>

      {/* Stat tiles */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile
          label="Verified domains"
          value={domains?.verified ?? "—"}
          sub={domains && domains.pending > 0 ? `${domains.pending} pending` : "ready to scan"}
          icon={<GlobeIcon className="h-4 w-4" />}
        />
        <StatTile
          label="Scans run"
          value="0"
          sub="all time"
          icon={<TargetIcon className="h-4 w-4" />}
        />
        <StatTile
          label="Findings"
          value="0"
          sub="critical + high"
          icon={<BugIcon className="h-4 w-4" />}
        />
      </section>

      {/* Primary call-to-action */}
      <section className="rounded-2xl border border-foreground/[0.08] bg-foreground/[0.03] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-sm dark:border-white/[0.08] dark:bg-white/[0.03]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-serif text-xl">
              {domains && domains.verified > 0
                ? "Run your first scan."
                : "Verify a domain to start scanning."}
            </h2>
            <p className="text-[13.5px] text-muted-foreground">
              {domains && domains.verified > 0
                ? "Pick a verified domain and describe what you want tested."
                : "Hermite only scans domains you've proven to own via DNS."}
            </p>
          </div>
          <Button
            asChild
            className="relative h-11 w-full shrink-0 rounded-full px-6 text-[13px] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_16px_-4px_rgba(0,0,0,0.3)] transition-all duration-200 hover:translate-y-[-1px] sm:w-auto"
          >
            <Link
              href={domains && domains.verified > 0 ? "/function/tasks" : "/onboarding/domain"}
              prefetch={false}
            >
              {domains && domains.verified > 0 ? "New scan" : "Verify a domain"}
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Domains block */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Your scope</p>
            <h2 className="font-serif text-xl">Domains</h2>
          </div>
          <Link
            href="/domains"
            prefetch={false}
            className="group inline-flex items-center gap-1 text-[13px] text-muted-foreground transition hover:text-foreground"
          >
            Manage
            <ArrowRightIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </Link>
        </div>

        {domains === null ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : domains.items.length === 0 ? (
          <Link
            href="/onboarding/domain"
            prefetch={false}
            className="flex items-center justify-between rounded-xl border border-dashed border-foreground/15 p-5 text-left transition hover:border-foreground/30 hover:bg-foreground/[0.02] dark:border-white/15 dark:hover:bg-white/[0.02]"
          >
            <div className="space-y-0.5">
              <div className="text-sm font-medium">No domains yet</div>
              <div className="text-[13px] text-muted-foreground">
                Add the apex you want to scan (e.g. <code className="font-mono">example.com</code>).
              </div>
            </div>
            <PlusIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        ) : (
          <ul className="divide-y divide-foreground/[0.08] rounded-xl border border-foreground/[0.08] bg-foreground/[0.02] dark:divide-white/[0.08] dark:border-white/[0.08] dark:bg-white/[0.02]">
            {domains.items.map((d) => (
              <li key={d.id} className="flex items-center justify-between px-5 py-3.5">
                <div className="flex items-center gap-3">
                  {d.status === "verified" ? (
                    <CheckCircle2Icon className="h-4 w-4 text-foreground/70" />
                  ) : (
                    <CircleDashedIcon className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span className="font-mono text-sm">{d.domain}</span>
                </div>
                <span
                  className={cn(
                    "text-[11px] uppercase tracking-wider",
                    d.status === "verified" ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {d.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Activity (placeholder for now) */}
      <section className="space-y-3">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Activity</p>
          <h2 className="font-serif text-xl">Recent</h2>
        </div>
        <p className="rounded-xl border border-dashed border-foreground/10 p-6 text-center text-[13px] text-muted-foreground dark:border-white/10">
          Nothing yet. Scans, findings and tool calls will show up here.
        </p>
      </section>
    </div>
  );
}

function StatTile({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  sub: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-foreground/[0.08] bg-foreground/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-sm dark:border-white/[0.08] dark:bg-white/[0.03]">
      <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
        <span>{label}</span>
        {icon}
      </div>
      <div className="mt-3 hermite-display text-[40px] leading-none tracking-tight">{value}</div>
      <div className="mt-1 text-[12px] text-muted-foreground">{sub}</div>
    </div>
  );
}
