"use client";

import type { ReactNode } from "react";
import * as React from "react";

import { SidebarProvider } from "@/components/ui/sidebar";
import { MOCK } from "@/lib/mock/enabled";
import { authClient } from "@/lib/neon-auth-client";
import { cn } from "@/lib/utils";

import { MainContent } from "./_components/main-content";
import { TopBar } from "./_components/shell/top-bar";

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  // Client-side auth gate — a quick confirmation that the Neon Auth session is
  // real. The proxy middleware already does a cheap "cookie present" check; this
  // calls getSession() to hydrate the user and bounces the browser to /login if
  // none. We render nothing until confirmed so no protected UI flashes.
  const [authed, setAuthed] = React.useState(false);
  React.useEffect(() => {
    // Mock mode (NEXT_PUBLIC_MOCK=1) runs without a backend or auth server.
    if (MOCK) {
      setAuthed(true);
      return;
    }
    let alive = true;
    void (async () => {
      try {
        const { data } = await authClient.getSession();
        if (!alive) return;
        if (data?.user) setAuthed(true);
        else window.location.href = "/login";
      } catch {
        if (alive) window.location.href = "/login";
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!authed) return null;

  return (
    // SidebarProvider stays for its mobile detection, which the company and user
    // menus read; the app now navigates from the top bar instead of a sidebar.
    <SidebarProvider defaultOpen={false} className="console-canvas flex-col">
      <TopBar />
      <main
        className={cn(
          "flex min-w-0 flex-1 flex-col overflow-x-hidden",
          "[html[data-content-layout=centered]_&>*]:mx-auto",
          "[html[data-content-layout=centered]_&>*]:w-full",
          "[html[data-content-layout=centered]_&>*]:max-w-screen-2xl",
        )}
      >
        <MainContent>{children}</MainContent>
      </main>
    </SidebarProvider>
  );
}
