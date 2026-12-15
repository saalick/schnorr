"use client";

import { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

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
      router.replace("/domains");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Signup failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex h-dvh">
      {/* Left panel */}
      <div className="hidden flex-col items-center justify-center bg-primary p-12 text-center lg:flex lg:w-1/3">
        <div className="relative flex flex-col items-center justify-center gap-8">
          <div className="absolute size-80 rounded-full border border-primary-foreground/10" />
          <div className="absolute size-60 rounded-full border border-primary-foreground/15" />
          <div className="absolute size-40 rounded-full border border-primary-foreground/20" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark-white.svg" alt="" width={128} height={128} className="relative" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-wordmark-white.svg" alt="HERMITE" width={260} height={46} className="relative" />
        </div>
      </div>

      {/* Right panel */}
      <div className="flex w-full items-center justify-center bg-background p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-8 py-24 lg:py-32">
          <div className="space-y-4 text-center">
            <h2 className="text-2xl font-medium tracking-tight">{t("Create your Hermite account")}</h2>
            <p className="mx-auto max-w-xl text-muted-foreground">
              {t("Sign up to start scanning domains you own for security issues.")}
            </p>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="username">{t("Username")}</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="alice"
                autoFocus
                disabled={submitting}
                autoComplete="username"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">{t("Email (optional)")}</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={submitting}
                autoComplete="email"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">{t("Password")}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm">{t("Confirm password")}</Label>
              <Input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
              />
            </div>
            {error && (
              <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? t("Creating account…") : t("Create account")}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            {t("Already have an account?")}{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              {t("Sign in")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
