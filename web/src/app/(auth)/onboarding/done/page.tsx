"use client";

import { useEffect } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowRightIcon, GlobeIcon, LayoutDashboardIcon, TargetIcon } from "lucide-react";

import { OnboardingShell } from "@/app/(auth)/_components/onboarding-shell";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { auth } from "@/lib/auth";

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
      title: t("Run your first scan"),
      body: t("Describe a goal. Hermite plans, runs the tools, returns findings."),
    },
    {
      href: "/dashboard",
      icon: LayoutDashboardIcon,
      title: t("Watch the dashboard"),
      body: t("Live findings, token spend, every tool call an agent makes."),
    },
    {
      href: "/domains",
      icon: GlobeIcon,
      title: t("Add another domain"),
      body: t("Each verified apex covers all its subdomains automatically."),
    },
  ];

  return (
    <OnboardingShell
      step={3}
      title={t("You're ready.")}
      lede={t("Pick anything below. Nothing is locked — you can come back to any of these from the sidebar.")}
    >
      <div className="space-y-3">
        {cards.map((c) => (
          <Link
            key={c.href}
            prefetch={false}
            href={c.href}
            className="group flex items-center gap-4 rounded-2xl border border-foreground/[0.06] bg-foreground/[0.02] p-4 backdrop-blur-sm transition-all hover:translate-y-[-1px] hover:bg-foreground/[0.04] dark:border-white/[0.08] dark:bg-white/[0.02] dark:hover:bg-white/[0.04]"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-foreground/[0.04] text-foreground/80 dark:bg-white/[0.06]">
              <c.icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="text-sm font-medium">{c.title}</div>
              <div className="text-[13px] text-muted-foreground">{c.body}</div>
            </div>
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-foreground" />
          </Link>
        ))}

        <div className="pt-2">
          <Button
            asChild
            className="h-11 w-full rounded-full text-[13px] font-medium transition-transform hover:translate-y-[-1px]"
          >
            <Link prefetch={false} href="/function/tasks">
              {t("Jump to tasks")}
            </Link>
          </Button>
        </div>
      </div>
    </OnboardingShell>
  );
}
