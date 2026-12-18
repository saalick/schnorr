"use client";

import { useEffect, useReducer } from "react";

import { useRouter } from "next/navigation";

import { AUTH_BUTTON_CLS, AUTH_INPUT_CLS, cn, OnboardingShell } from "@/app/(auth)/_components/onboarding-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";

import { initialSetupPageState, setupPageReducer } from "./_state/setup-page.reducer";

export default function SetupPage() {
  const router = useRouter();
  const [state, dispatch] = useReducer(setupPageReducer, initialSetupPageState);
  const { password, confirm, setupToken } = state.form;
  // when the initialization state cannot be fetched, do not default to "not initialized" — that would show the setup form to an
  // instance that already has a password, and following it would overwrite the original. Close the entrance instead.
  const { checking, unavailable, submitting: loading, error } = state.status;

  useEffect(() => {
    api
      .authStatus()
      .then(({ initialized }) => {
        if (initialized) router.replace("/login");
      })
      .catch((err) => {
        dispatch({
          type: "statusCheckFailed",
          error: err instanceof Error ? err.message : t("Unable to connect to the backend service"),
        });
      })
      .finally(() => dispatch({ type: "statusChecked" }));
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      dispatch({ type: "validationFailed", error: t("The two passwords do not match") });
      return;
    }
    if (password.length < 12) {
      dispatch({ type: "validationFailed", error: t("Password must be at least 12 characters") });
      return;
    }
    dispatch({ type: "submitStarted" });
    try {
      const { token } = await api.initPassword(password, setupToken.trim());
      auth.setToken(token);
      router.replace("/function/tasks");
    } catch (err) {
      dispatch({ type: "submitFailed", error: err instanceof Error ? err.message : t("Initialization failed") });
    } finally {
      dispatch({ type: "submitFinished" });
    }
  }

  if (checking) return null;

  return (
    <OnboardingShell
      eyebrow={t("Setup")}
      title={unavailable ? t("Backend unavailable.") : t("One last step.")}
      lede={
        unavailable
          ? t(
              "The backend or database is temporarily unreachable. To avoid overwriting an existing password, setup is paused — restore the service and retry.",
            )
          : t(
              "Enter the setup token from the server log and set an admin password. This creates the break-glass account for this instance.",
            )
      }
      topRight={<span />}
    >
      {unavailable ? (
        <div className="space-y-6">
          {error && <p className="text-destructive text-sm">{error}</p>}
          <Button type="button" className={AUTH_BUTTON_CLS} onClick={() => window.location.reload()}>
            {t("Retry →")}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="setup-token" className="eyebrow">
              {t("Setup token")}
            </Label>
            <Input
              id="setup-token"
              value={setupToken}
              onChange={(e) => dispatch({ type: "formFieldChanged", patch: { setupToken: e.target.value } })}
              placeholder={t("Printed in the server log at startup")}
              autoFocus
              autoComplete="off"
              className={cn(AUTH_INPUT_CLS, "font-mono")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className="eyebrow">
              {t("New password")}
            </Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => dispatch({ type: "formFieldChanged", patch: { password: e.target.value } })}
              placeholder={t("At least 12 characters")}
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
              onChange={(e) => dispatch({ type: "formFieldChanged", patch: { confirm: e.target.value } })}
              placeholder={t("Enter the password again")}
              autoComplete="new-password"
              className={AUTH_INPUT_CLS}
            />
          </div>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <Button
            type="submit"
            className={AUTH_BUTTON_CLS}
            disabled={loading || !setupToken.trim() || !password || !confirm}
          >
            {loading ? t("Saving…") : t("Set password and sign in →")}
          </Button>
          <p className="border-t pt-4 text-muted-foreground text-xs leading-relaxed">
            {t(
              "Traffic capture is off by default. Enable it in System → Settings after setup if you need provable HTTP findings.",
            )}
          </p>
        </form>
      )}
    </OnboardingShell>
  );
}
