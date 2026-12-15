"use client";

import { useCallback, useEffect, useState } from "react";

import { CheckCircle2Icon, CircleDashedIcon, CopyIcon, ShieldCheckIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import type { VerifiedDomain } from "@/lib/types";

export default function DomainsPage() {
  const [domains, setDomains] = useState<VerifiedDomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDomain, setNewDomain] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setDomains(await api.listDomains());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    if (!newDomain.trim()) return;
    setAdding(true);
    try {
      const d = await api.addDomain(newDomain.trim().toLowerCase());
      setDomains((prev) => [d, ...prev]);
      setNewDomain("");
    } catch (err) {
      setAddError(err instanceof Error ? err.message : t("Could not add domain"));
    } finally {
      setAdding(false);
    }
  }

  async function handleVerify(id: number) {
    setActionBusy(id);
    setActionError(null);
    try {
      const d = await api.verifyDomain(id);
      setDomains((prev) => prev.map((x) => (x.id === id ? d : x)));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t("Verification failed"));
    } finally {
      setActionBusy(null);
    }
  }

  async function handleDelete(id: number) {
    setActionBusy(id);
    try {
      await api.deleteDomain(id);
      setDomains((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t("Could not remove domain"));
    } finally {
      setActionBusy(null);
    }
  }

  function copy(text: string) {
    void navigator.clipboard.writeText(text);
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
      <div className="flex items-center gap-3">
        <ShieldCheckIcon className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-xl font-semibold">{t("Verified Domains")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("Prove you own a domain by publishing a DNS TXT record, then run scans against it.")}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-medium">{t("Add a domain")}</h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="new-domain">{t("Domain")}</Label>
              <Input
                id="new-domain"
                placeholder="example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                disabled={adding}
              />
            </div>
            <Button type="submit" disabled={adding || !newDomain.trim()}>
              {adding ? t("Adding…") : t("Add domain")}
            </Button>
          </form>
          {addError && <p className="mt-3 text-sm text-destructive">{addError}</p>}
        </CardContent>
      </Card>

      {actionError && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {actionError}
        </div>
      )}

      <div className="space-y-4">
        {loading && <p className="text-sm text-muted-foreground">{t("Loading…")}</p>}
        {!loading && domains.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              {t("No domains yet. Add your first one above.")}
            </CardContent>
          </Card>
        )}
        {domains.map((d) => (
          <Card key={d.id}>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-base">{d.domain}</span>
                {d.status === "verified" ? (
                  <Badge className="gap-1 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400">
                    <CheckCircle2Icon className="h-3.5 w-3.5" />
                    {t("Verified")}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1">
                    <CircleDashedIcon className="h-3.5 w-3.5" />
                    {t("Pending")}
                  </Badge>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleDelete(d.id)}
                disabled={actionBusy === d.id}
                aria-label={t("Remove")}
              >
                <Trash2Icon className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {d.status === "verified" ? (
                <p className="text-sm text-muted-foreground">
                  {t("Verified on {date}", {
                    date: d.verified_at ? new Date(d.verified_at).toLocaleString() : "—",
                  })}
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {t(
                      "Add this DNS TXT record on your domain, then click Verify. DNS changes can take a few minutes to propagate.",
                    )}
                  </p>
                  <div className="space-y-2 rounded-md border bg-muted/30 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs uppercase tracking-wide text-muted-foreground">{t("Name")}</div>
                        <div className="font-mono">{d.txt_name}</div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => copy(d.txt_name)}>
                        <CopyIcon className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs uppercase tracking-wide text-muted-foreground">{t("Value")}</div>
                        <div className="break-all font-mono">{d.txt_value}</div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => copy(d.txt_value)}>
                        <CopyIcon className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <Button onClick={() => handleVerify(d.id)} disabled={actionBusy === d.id}>
                    {actionBusy === d.id ? t("Checking DNS…") : t("Verify")}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
