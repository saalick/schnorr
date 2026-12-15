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
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="mx-auto w-full max-w-5xl px-6 pt-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-wordmark.svg" alt="HERMITE" className="h-7 w-auto dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-wordmark-white.svg" alt="HERMITE" className="hidden h-7 w-auto dark:block" />
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-md space-y-12">
          <div className="space-y-5">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Create account</p>
            <h1 className="hermite-display text-6xl">{t("Start scanning your domains.")}</h1>
            <p className="max-w-sm text-base leading-relaxed text-muted-foreground">
              {t(
                "Hermite only scans targets you have proven to own. Sign up, verify a domain by DNS, then run autonomous pentests against it.",
              )}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-xs uppercase tracking-wider text-muted-foreground">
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
                className="h-11 rounded-none border-x-0 border-t-0 border-b bg-transparent px-0 text-base shadow-none focus-visible:border-foreground focus-visible:ring-0"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs uppercase tracking-wider text-muted-foreground">
                {t("Email (optional)")}
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={submitting}
                autoComplete="email"
                className="h-11 rounded-none border-x-0 border-t-0 border-b bg-transparent px-0 text-base shadow-none focus-visible:border-foreground focus-visible:ring-0"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs uppercase tracking-wider text-muted-foreground">
                {t("Password")}
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
                className="h-11 rounded-none border-x-0 border-t-0 border-b bg-transparent px-0 text-base shadow-none focus-visible:border-foreground focus-visible:ring-0"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm" className="text-xs uppercase tracking-wider text-muted-foreground">
                {t("Confirm password")}
              </Label>
              <Input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
                className="h-11 rounded-none border-x-0 border-t-0 border-b bg-transparent px-0 text-base shadow-none focus-visible:border-foreground focus-visible:ring-0"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button
              type="submit"
              disabled={submitting}
              className="h-12 w-full rounded-none text-sm uppercase tracking-wider"
            >
              {submitting ? t("Creating account…") : t("Create account →")}
            </Button>
          </form>

          <p className="border-t pt-6 text-sm text-muted-foreground">
            {t("Already have an account?")}{" "}
            <Link href="/login" className="underline underline-offset-4 hover:text-foreground">
              {t("Sign in.")}
            </Link>
          </p>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-6 pb-8 text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} Hermite. An autonomous pentesting console.</p>
      </footer>
    </div>
  );
}
