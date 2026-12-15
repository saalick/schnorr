"use client";

import { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { OnboardingShell } from "@/app/(auth)/_components/onboarding-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";

export default function SignupPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!username.trim()) {
      setError(t("Username is required"));
      return;
    }
    if (password.length < 10) {
      setError(t("Password must be at least 10 characters"));
      return;
    }
    if (password !== confirm) {
      setError(t("The two passwords do not match"));
      return;
    }
    setSubmitting(true);
    try {
      const { token } = await api.signup(username.trim(), password, email.trim() || undefined);
      auth.setToken(token);
      router.replace("/onboarding/domain");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Signup failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <OnboardingShell
      step={1}
      title={t("Create your account")}
      lede={t("A minute now, and Hermite starts scanning the domains you own.")}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="username" className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {t("Username")}
            </Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="alice"
              autoFocus
              disabled={submitting}
              autoComplete="username"
              className="h-10 rounded-lg border-foreground/10 bg-foreground/[0.02] px-3.5 text-[14px] shadow-none backdrop-blur-sm transition-colors focus-visible:border-foreground/30 focus-visible:ring-0 dark:border-white/10 dark:bg-white/[0.03]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {t("Email")} <span className="text-muted-foreground/60">· {t("optional")}</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={submitting}
              autoComplete="email"
              className="h-10 rounded-lg border-foreground/10 bg-foreground/[0.02] px-3.5 text-[14px] shadow-none backdrop-blur-sm transition-colors focus-visible:border-foreground/30 focus-visible:ring-0 dark:border-white/10 dark:bg-white/[0.03]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {t("Password")}
            </Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("10+ chars")}
              disabled={submitting}
              autoComplete="new-password"
              className="h-10 rounded-lg border-foreground/10 bg-foreground/[0.02] px-3.5 text-[14px] shadow-none backdrop-blur-sm transition-colors focus-visible:border-foreground/30 focus-visible:ring-0 dark:border-white/10 dark:bg-white/[0.03]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm" className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {t("Confirm")}
            </Label>
            <Input
              id="confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t("Re-enter")}
              disabled={submitting}
              autoComplete="new-password"
              className="h-10 rounded-lg border-foreground/10 bg-foreground/[0.02] px-3.5 text-[14px] shadow-none backdrop-blur-sm transition-colors focus-visible:border-foreground/30 focus-visible:ring-0 dark:border-white/10 dark:bg-white/[0.03]"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={submitting}
          className="h-11 w-full rounded-full text-[13px] font-medium transition-transform hover:translate-y-[-1px]"
        >
          {submitting ? t("Creating account…") : t("Continue")}
        </Button>

        <p className="pt-1 text-center text-[13px] text-muted-foreground">
          {t("Already have an account?")}{" "}
          <Link href="/login" className="text-foreground underline-offset-4 transition hover:underline">
            {t("Sign in")}
          </Link>
        </p>
      </form>
    </OnboardingShell>
  );
}
