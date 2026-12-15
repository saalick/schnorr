"use client";

import { useEffect } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowRightIcon, CheckIcon, GlobeIcon, LayoutDashboardIcon, TargetIcon } from "lucide-react";

import { OnboardingShell } from "@/app/(auth)/_components/onboarding-shell";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { auth } from "@/lib/auth";

function CelebrationAside() {
  return (
    <div className="max-w-xl space-y-6">
      <div className="inline-flex items-center gap-3 rounded-full border bg-background/60 px-4 py-1.5 text-xs uppercase tracking-wider">
        <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-background">
          <CheckIcon className="h-3 w-3" />
        </span>
        {t("Domain verified")}
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[
          { k: "DOMAINS", v: "1" },
          { k: "SCANS RUN", v: "0" },
          { k: "AVG SCAN", v: "~20 min" },
        ].map((s) => (
          <div key={s.k} className="rounded-md border bg-background/40 p-4">
            <div className="hermite-display text-4xl">{s.v}</div>
            <div className="mt-1 text-[10px] text-muted-foreground uppercase tracking-wider">{s.k}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OnboardingDonePage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const qs = new URLSearchParams(window.location.search);
    if (qs.has("preview")) return;
    if (!auth.getToken()) router.replace("/signup");
  }, [router]);

  const cards = [
    {
      href: "/function/tasks",
      icon: TargetIcon,
      eyebrow: "01",
      title: t("Create your first scan"),
      body: t("Describe a goal. Hermite plans, runs the tools, and brings back evidence-linked findings."),
    },
    {
      href: "/dashboard",
      icon: LayoutDashboardIcon,
      eyebrow: "02",
      title: t("Watch the dashboard"),
      body: t("Live findings, token spend, and every tool call an agent makes while a scan runs."),
    },
    {
      href: "/domains",
      icon: GlobeIcon,
      eyebrow: "03",
      title: t("Add another domain"),
      body: t("Each verified apex covers all of its subdomains. No per-subdomain re-verification needed."),
    },
  ];

  return (
    <OnboardingShell
      step={3}
      eyebrow={t("All set · Step 3 of 3")}
      title={
        <>
          You&apos;re
          <br />
          ready to scan.
        </>
      }
      lede={t(
        "Pick anything below. Nothing is in a locked order — you can come back to any of these from the sidebar at any time.",
      )}
      aside={<CelebrationAside />}
    >
      <div className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl">{t("What now?")}</h2>
          <p className="text-muted-foreground text-sm">{t("Three good places to start.")}</p>
        </div>

        <ul className="space-y-3">
          {cards.map((c) => (
            <li key={c.href}>
              <Link
                prefetch={false}
                href={c.href}
                className="group flex items-start gap-4 rounded-md border bg-background/60 p-4 transition hover:bg-muted/40"
              >
                <span className="pt-1 text-muted-foreground text-xs uppercase tracking-wider">{c.eyebrow}</span>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2 font-serif text-lg">
                    <c.icon className="h-4 w-4" />
                    {c.title}
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">{c.body}</p>
                </div>
                <ArrowRightIcon className="mt-1 h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground" />
              </Link>
            </li>
          ))}
        </ul>

        <Button asChild className="h-12 w-full text-sm uppercase tracking-wider">
          <Link prefetch={false} href="/function/tasks">
            {t("Jump to tasks →")}
          </Link>
        </Button>
      </div>
    </OnboardingShell>
  );
}
