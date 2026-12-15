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
      eyebrow={t("Create account · Step 1 of 3")}
      title={
        <>
          Scan
          <br />
          what you own.
          <br />
          <span className="text-muted-foreground">Nothing more.</span>
        </>
      }
      lede={t(
        "Hermite is an autonomous pentesting agent that only runs against domains you have proven to control through DNS. Sign up now — verify in the next step.",
      )}
    >
      <div className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl">{t("Create your account")}</h2>
          <p className="text-muted-foreground text-sm">{t("Takes less than a minute.")}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="username" className="text-[11px] text-muted-foreground uppercase tracking-wider">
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
              className="h-11 bg-background text-base shadow-none"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email" className="text-[11px] text-muted-foreground uppercase tracking-wider">
              {t("Email")} <span className="text-muted-foreground/60">· optional</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={submitting}
              autoComplete="email"
              className="h-11 bg-background text-base shadow-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[11px] text-muted-foreground uppercase tracking-wider">
                {t("Password")}
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
                className="h-11 bg-background text-base shadow-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm" className="text-[11px] text-muted-foreground uppercase tracking-wider">
                {t("Confirm")}
              </Label>
              <Input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
                className="h-11 bg-background text-base shadow-none"
              />
            </div>
          </div>
          <p className="text-muted-foreground text-xs">{t("At least 10 characters. Mix it up.")}</p>

          {error && (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-destructive text-sm">
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="h-12 w-full text-sm uppercase tracking-wider">
            {submitting ? t("Creating account…") : t("Continue →")}
          </Button>
        </form>

        <div className="border-t pt-5 text-muted-foreground text-sm">
          {t("Already have an account?")}{" "}
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
            {t("Sign in")}
          </Link>
        </div>
      </div>
    </OnboardingShell>
  );
}
