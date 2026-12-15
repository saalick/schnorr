"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { CheckIcon, CopyIcon } from "lucide-react";

import { OnboardingShell } from "@/app/(auth)/_components/onboarding-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import type { VerifiedDomain } from "@/lib/types";

type Phase = "add" | "verify" | "verified";

function DNSPreview({ domain, txtValue }: { domain: string; txtValue?: string }) {
  return (
    <div className="max-w-xl overflow-hidden rounded-md border bg-card/60 font-mono text-[12px] shadow-inner">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2 text-[10px] text-muted-foreground uppercase tracking-wider">
        <span className="size-2 rounded-full bg-muted-foreground/40" />
        <span className="size-2 rounded-full bg-muted-foreground/40" />
        <span className="size-2 rounded-full bg-muted-foreground/40" />
        <span className="ml-2">dig _hermite.{domain} TXT</span>
      </div>
      <pre className="whitespace-pre-wrap px-3 py-4 text-foreground/90 leading-relaxed">
        {`; <<>> HERMITE scope-check <<>>
;; QUESTION
;_hermite.${domain}.    IN    TXT

;; ANSWER
_hermite.${domain}. 300 IN TXT  ` +
          (txtValue ? `"${txtValue}"` : `"hermite-verify=<your token>"`) +
          `

;; STATUS: ${txtValue ? "AWAITING VERIFY" : "PENDING"}
;; HERMITE WILL CHECK THIS RECORD WHEN YOU PRESS VERIFY
`}
      </pre>
    </div>
  );
}

export default function OnboardingDomainPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("add");
  const [domainInput, setDomainInput] = useState("");
  const [current, setCurrent] = useState<VerifiedDomain | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"name" | "value" | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const qs = new URLSearchParams(window.location.search);
    if (qs.has("preview")) return;
    if (!auth.getToken()) router.replace("/signup");
  }, [router]);

  useEffect(() => {
    void (async () => {
      try {
        const existing = await api.listDomains();
        if (existing.length === 0) return;
        const first = existing[0];
        setCurrent(first);
        setPhase(first.status === "verified" ? "verified" : "verify");
      } catch {
        /* ignore */
      }
    })();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const d = domainInput.trim().toLowerCase();
    if (!d) return;
    setSubmitting(true);
    try {
      const row = await api.addDomain(d);
      setCurrent(row);
      setPhase("verify");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not add this domain"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerify() {
    if (!current) return;
    setSubmitting(true);
    setError(null);
    try {
      const row = await api.verifyDomain(current.id);
      setCurrent(row);
      if (row.status === "verified") {
        setPhase("verified");
        setTimeout(() => router.replace("/onboarding/done"), 900);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Verification failed"));
    } finally {
      setSubmitting(false);
    }
  }

  async function copy(text: string, key: "name" | "value") {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1400);
  }

  // Shared aside (left-column content below the lede) for all sub-phases.
  const previewDomain = current?.domain || (domainInput.trim() ? domainInput.trim().toLowerCase() : "example.com");

  if (phase === "add") {
    return (
      <OnboardingShell
        step={2}
        eyebrow={t("Prove ownership · Step 2 of 3")}
        title={
          <>
            Which
            <br />
            domain
            <br />
            <span className="text-muted-foreground">do you own?</span>
          </>
        }
        lede={t(
          "Enter the apex domain you want Hermite to scan. We'll generate a one-time DNS TXT record for proof-of-ownership. Subdomains are covered automatically.",
        )}
        aside={<DNSPreview domain={previewDomain} />}
      >
        <div className="space-y-6">
          <div className="space-y-1">
            <h2 className="font-serif text-2xl">{t("Add your first domain")}</h2>
            <p className="text-muted-foreground text-sm">{t("Only the apex — subdomains come for free.")}</p>
          </div>

          <form onSubmit={handleAdd} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="domain" className="text-[11px] text-muted-foreground uppercase tracking-wider">
                {t("Apex domain")}
              </Label>
              <Input
                id="domain"
                placeholder="example.com"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                autoFocus
                disabled={submitting}
                className="h-11 bg-background font-mono text-base shadow-none"
              />
              <p className="text-muted-foreground text-xs">
                {t("Use the apex form like {ex}, not a subdomain.", { ex: "example.com" })}
              </p>
            </div>
            {error && (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-destructive text-sm">
                {error}
              </p>
            )}
            <Button
              type="submit"
              disabled={submitting || !domainInput.trim()}
              className="h-12 w-full text-sm uppercase tracking-wider"
            >
              {submitting ? t("Generating challenge…") : t("Generate TXT challenge →")}
            </Button>
          </form>
        </div>
      </OnboardingShell>
    );
  }

  if (phase === "verified" && current) {
    return (
      <OnboardingShell
        step={2}
        eyebrow={t("Verified · Step 2 of 3")}
        title={
          <>
            Ownership
            <br />
            confirmed.
          </>
        }
        lede={t("Hermite can now scan {domain} and any subdomain under it.", { domain: current.domain })}
      >
        <div className="flex items-center gap-4 rounded-md border bg-background p-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-foreground bg-foreground text-background">
            <CheckIcon className="h-5 w-5" />
          </span>
          <div className="space-y-0.5">
            <div className="font-serif text-lg">{current.domain}</div>
            <div className="text-muted-foreground text-xs">{t("Taking you to the next step…")}</div>
          </div>
        </div>
      </OnboardingShell>
    );
  }

  // phase === "verify"
  return (
    <OnboardingShell
      step={2}
      eyebrow={t("Publish TXT · Step 2 of 3")}
      title={
        <>
          One DNS
          <br />
          record away.
        </>
      }
      lede={t(
        "Add this TXT record to your DNS. Hermite will query it live when you press Verify. Propagation can take a few minutes.",
      )}
      aside={<DNSPreview domain={previewDomain} txtValue={current?.txt_value} />}
    >
      <div className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl">{t("Publish the record")}</h2>
          <p className="text-muted-foreground text-sm">
            {t("Where: your DNS provider. What: a new TXT record on the exact name below.")}
          </p>
        </div>

        <div className="space-y-3 rounded-md border bg-background p-4 font-mono text-sm">
          <RecordRow k={t("Type")} v="TXT" copyable={false} />
          <RecordRow
            k={t("Name")}
            v={current?.txt_name ?? ""}
            onCopy={() => current && copy(current.txt_name, "name")}
            copied={copied === "name"}
          />
          <RecordRow
            k={t("Value")}
            v={current?.txt_value ?? ""}
            onCopy={() => current && copy(current.txt_value, "value")}
            copied={copied === "value"}
          />
          <RecordRow k="TTL" v={t("300 or less")} copyable={false} />
        </div>

        {error && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-destructive text-sm">
            {error}
          </p>
        )}

        <div className="space-y-3">
          <Button onClick={handleVerify} disabled={submitting} className="h-12 w-full text-sm uppercase tracking-wider">
            {submitting ? t("Checking DNS…") : t("Verify ownership →")}
          </Button>
          <button
            type="button"
            onClick={() => {
              setCurrent(null);
              setDomainInput("");
              setPhase("add");
              setError(null);
            }}
            className="text-muted-foreground text-xs underline underline-offset-4 hover:text-foreground"
          >
            {t("Use a different domain")}
          </button>
        </div>
      </div>
    </OnboardingShell>
  );
}

function RecordRow({
  k,
  v,
  copyable = true,
  onCopy,
  copied,
}: {
  k: string;
  v: string;
  copyable?: boolean;
  onCopy?: () => void;
  copied?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b pb-3 last:border-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{k}</div>
        <div className="break-all">{v}</div>
      </div>
      {copyable && onCopy && (
        <button
          type="button"
          onClick={onCopy}
          className="shrink-0 text-muted-foreground hover:text-foreground"
          aria-label="Copy"
        >
          {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}
