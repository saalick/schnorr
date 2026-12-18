"use client";

import { useEffect } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowRightIcon, GlobeIcon, LayoutDashboardIcon, TargetIcon } from "lucide-react";

import { AUTH_BUTTON_CLS, OnboardingShell } from "@/app/(auth)/_components/onboarding-shell";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { authClient } from "@/lib/neon-auth-client";

const CARD_CLS =
  "group flex items-center gap-3 rounded-lg border bg-background/50 p-3 transition-colors hover:border-primary/40 hover:bg-accent/50";

export default function OnboardingDonePage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const qs = new URLSearchParams(window.location.search);
    if (qs.has("preview")) return;
    let alive = true;
    void (async () => {
      try {
        const { data } = await authClient.getSession();
        if (!alive) return;
        if (!data?.user) router.replace("/signup");
      } catch {
        if (alive) router.replace("/signup");
      }
    })();
    return () => {
      alive = false;
    };
  }, [router]);

  const cards = [
    {
      href: "/function/tasks",
      icon: TargetIcon,
      title: t("Run your first scan"),
      body: t("Describe a goal. Schnorr plans, runs the tools, returns findings."),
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
      body: t("Each verified apex covers all its subdomains."),
    },
  ];

  return (
    <OnboardingShell
      step={3}
      title={t("You're ready.")}
      lede={t("Pick anything below. Nothing is locked — you can come back from the sidebar anytime.")}
    >
      <div className="space-y-2.5">
        {cards.map((c) => (
          <Link key={c.href} prefetch={false} href={c.href} className={CARD_CLS}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-primary/10 text-primary">
              <c.icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="font-medium text-[13.5px] leading-tight">{c.title}</div>
              <div className="text-[12.5px] text-muted-foreground leading-snug">{c.body}</div>
            </div>
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-foreground" />
          </Link>
        ))}

        <div className="pt-1">
          <Button asChild className={AUTH_BUTTON_CLS}>
            <Link prefetch={false} href="/function/tasks">
              {t("Jump to tasks")}
            </Link>
          </Button>
        </div>
      </div>
    </OnboardingShell>
  );
}
