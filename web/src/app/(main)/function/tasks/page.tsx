"use client";

import { useCallback, useEffect, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowRightIcon, PlayIcon, PlusIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Task, VerifiedDomain } from "@/lib/types";
import { cn } from "@/lib/utils";

const INPUT_CLS =
  "w-full rounded-xl border border-foreground/10 bg-foreground/[0.03] px-3.5 py-2.5 text-[14px] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition-all duration-200 focus-visible:border-foreground/20 focus-visible:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/10 dark:border-white/10 dark:bg-white/[0.04] dark:focus-visible:border-white/20 dark:focus-visible:bg-white/[0.06] dark:focus-visible:ring-white/10";

const BUTTON_CLS =
  "relative h-11 w-full rounded-full text-[13px] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_16px_-4px_rgba(0,0,0,0.3)] transition-all duration-200 hover:translate-y-[-1px] active:scale-[0.99]";

export default function TasksPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [domains, setDomains] = useState<VerifiedDomain[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.tasks();
      setTasks(r.tasks);
    } catch {
      setTasks([]);
    }
    try {
      const d = await api.listDomains();
      setDomains(d);
    } catch {
      setDomains([]);
    }
  }, []);

  useEffect(() => {
    void load();
    const i = setInterval(load, 5000);
    return () => clearInterval(i);
  }, [load]);

  const verifiedDomains = domains.filter((d) => d.status === "verified");

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 px-6 py-10 sm:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Scans</p>
          <h1 className="hermite-display text-[40px] leading-[1.05] tracking-tight sm:text-[48px]">Your scans.</h1>
          <p className="max-w-lg text-[14px] leading-relaxed text-muted-foreground">
            Each scan points Hermite at one of your verified websites and reports what an attacker would find.
          </p>
        </div>
        <Button
          onClick={() => setModalOpen(true)}
          disabled={verifiedDomains.length === 0}
          className="h-11 rounded-full px-6 text-[13px] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_16px_-4px_rgba(0,0,0,0.3)]"
        >
          <PlusIcon className="h-4 w-4" />
          New scan
        </Button>
      </header>

      {verifiedDomains.length === 0 && (
        <div className="rounded-xl border border-dashed border-foreground/15 p-6 text-center text-[14px] text-muted-foreground dark:border-white/15">
          You need at least one verified website before you can scan.{" "}
          <Link
            href="/onboarding/domain"
            prefetch={false}
            className="font-medium text-foreground underline underline-offset-4"
          >
            Verify one now
          </Link>
          .
        </div>
      )}

      <section className="space-y-3">
        {tasks === null ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-foreground/10 p-10 text-center text-[14px] text-muted-foreground dark:border-white/10">
            No scans yet. Click <b className="text-foreground">New scan</b> above to run your first one.
          </div>
        ) : (
          <ul className="divide-y divide-foreground/[0.08] overflow-hidden rounded-xl border border-foreground/[0.08] bg-foreground/[0.02] dark:divide-white/[0.08] dark:border-white/[0.08] dark:bg-white/[0.02]">
            {tasks.map((t) => (
              <li key={t.id}>
                <Link
                  prefetch={false}
                  href={`/function/tasks/detail?id=${t.id}`}
                  className="group flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-foreground/[0.03] dark:hover:bg-white/[0.03]"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-3">
                      <StatusDot status={t.status} />
                      <span className="text-[14px] font-medium">{t.name || t.description || `Task #${t.id}`}</span>
                    </div>
                    <div className="truncate text-[12.5px] text-muted-foreground">
                      {t.goal.length > 120 ? `${t.goal.slice(0, 120)}…` : t.goal}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{t.status}</div>
                    <div className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {t.findings?.critical || 0} crit · {t.findings?.high || 0} high
                    </div>
                  </div>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {modalOpen && (
        <NewScanModal
          domains={verifiedDomains}
          onClose={() => setModalOpen(false)}
          onCreated={(id) => {
            setModalOpen(false);
            void load();
            router.push(`/function/tasks/detail?id=${id}`);
          }}
        />
      )}
    </div>
  );
}

function StatusDot({ status }: { status: Task["status"] }) {
  const color =
    status === "done" ? "bg-emerald-500" :
    status === "failed" || status === "timeout" ? "bg-destructive" :
    status === "running" ? "bg-amber-500 animate-pulse" :
    "bg-muted-foreground/40";
  return <span className={cn("block size-2 shrink-0 rounded-full", color)} />;
}

function NewScanModal({
  domains,
  onClose,
  onCreated,
}: {
  domains: VerifiedDomain[];
  onClose: () => void;
  onCreated: (taskId: string) => void;
}) {
  const [targetDomain, setTargetDomain] = useState(domains[0]?.domain ?? "");
  const [goal, setGoal] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const defaultGoal = `Scan https://${targetDomain || "<your-domain>"} for OWASP Top 10 vulnerabilities including SQL injection, XSS, broken access control, and misconfigurations. Success = at least one vetted finding or a clean pass with evidence.`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const finalGoal = goal.trim().length >= 80 ? goal.trim() : defaultGoal;
    if (!targetDomain) {
      setError("Pick a verified website.");
      return;
    }
    setSubmitting(true);
    try {
      const task = await api.createTask({
        description: `Scan of ${targetDomain}`,
        goal: finalGoal,
        targetDomain,
      });
      onCreated(String(task.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the scan");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />
      <div className="relative w-full max-w-md rounded-2xl border border-foreground/[0.08] bg-background p-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] dark:border-white/[0.08]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground dark:hover:bg-white/5"
          aria-label="Close dialog"
        >
          <XIcon className="h-4 w-4" />
        </button>

        <div className="mb-5 space-y-1.5">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">New scan</p>
          <h2 className="hermite-display text-[28px] leading-tight">Run a scan.</h2>
          <p className="text-[13px] text-muted-foreground">
            Pick a verified website. Hermite will plan the attack, run the tools, and write back findings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="target" className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Website
            </label>
            <select
              id="target"
              value={targetDomain}
              onChange={(e) => setTargetDomain(e.target.value)}
              disabled={submitting}
              className={INPUT_CLS}
            >
              {domains.map((d) => (
                <option key={d.id} value={d.domain} className="bg-background">
                  {d.domain}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="goal" className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Goal <span className="text-muted-foreground/60">· leave empty for OWASP Top-10 default</span>
            </label>
            <textarea
              id="goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder={defaultGoal}
              rows={4}
              disabled={submitting}
              className={`${INPUT_CLS} resize-none text-[13px] leading-relaxed`}
            />
          </div>

          {error && (
            <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13px] text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className={BUTTON_CLS}>
            {submitting ? "Starting…" : "Start scan"}
            {!submitting && <PlayIcon className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}
