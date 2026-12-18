"use client";

import { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { AUTH_BUTTON_CLS, AUTH_INPUT_CLS, OnboardingShell } from "@/app/(auth)/_components/onboarding-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/i18n";
import { authClient } from "@/lib/neon-auth-client";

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
    if (!email.trim()) {
      setError(t("Email is required"));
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
      // Neon Auth / Better Auth email signup. Session cookie is set by the
      // /api/auth handler; no token needs to be stored client-side.
      const { error: signupError } = await authClient.signUp.email({
        email: email.trim(),
        password,
        name: username.trim(),
      });
      if (signupError) {
        setError(signupError.message ?? t("Signup failed"));
        return;
      }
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
      lede={t("A minute now, and Schnorr starts scanning the domains you own.")}
    >
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="space-y-1.5">
          <Label htmlFor="username" className="eyebrow">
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
            className={AUTH_INPUT_CLS}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email" className="eyebrow">
            {t("Email")}
          </Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            disabled={submitting}
            autoComplete="email"
            className={AUTH_INPUT_CLS}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className="eyebrow">
            {t("Password")}
          </Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("At least 10 characters")}
            disabled={submitting}
            autoComplete="new-password"
            className={AUTH_INPUT_CLS}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirm" className="eyebrow">
            {t("Confirm password")}
          </Label>
          <Input
            id="confirm"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={t("Re-enter password")}
            disabled={submitting}
            autoComplete="new-password"
            className={AUTH_INPUT_CLS}
          />
        </div>

        {error && (
          <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-destructive text-sm">
            {error}
          </p>
        )}

        <Button type="submit" disabled={submitting} className={AUTH_BUTTON_CLS}>
          {submitting ? t("Creating account…") : t("Continue")}
        </Button>

        <p className="border-t pt-4 text-center text-[13px] text-muted-foreground">
          {t("Already have an account?")}{" "}
          <Link href="/login" className="text-foreground underline-offset-4 transition hover:underline">
            {t("Sign in")}
          </Link>
        </p>
      </form>
    </OnboardingShell>
  );
}
