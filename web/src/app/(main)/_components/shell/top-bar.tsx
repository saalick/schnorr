"use client";

import * as React from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Bell, ChevronDown, Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCurrentUser } from "@/hooks/use-current-user";
import { usePendingApprovals } from "@/hooks/use-pending-approvals";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { type NavGroup, type NavMainItem, sidebarItems } from "@/navigation/sidebar/sidebar-items";

import { CompanySwitcher } from "../sidebar/company-switcher";
import { NavUser } from "../sidebar/nav-user";
import { SearchDialog } from "../sidebar/search-dialog";

const APPROVALS_URL = "/system/intercept/approvals";

function useCurrentPath() {
  const raw = usePathname();
  // Static export adds a trailing slash, and some segments may be percent-encoded.
  let path = raw;
  try {
    path = decodeURIComponent(raw);
  } catch {
    /* keep the raw path */
  }
  return path.replace(/\/+$/, "") || "/";
}

function itemUrl(item: NavMainItem) {
  return "url" in item && item.url ? item.url : (item.subItems?.[0]?.url ?? "/");
}

// The most specific nav url that prefixes the path wins, so /system/intercept/assets
// highlights "Blocked targets" and not "Scan rules".
function activeItemId(path: string): string | null {
  let best: { id: string; len: number } | null = null;
  for (const group of sidebarItems) {
    for (const item of group.items) {
      const url = itemUrl(item);
      if ((path === url || path.startsWith(`${url}/`)) && (!best || url.length > best.len)) {
        best = { id: item.id, len: url.length };
      }
    }
  }
  return best?.id ?? null;
}

function groupHasItem(group: NavGroup, id: string | null) {
  return id !== null && group.items.some((item) => item.id === id);
}

function CountPill({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-warning px-1 font-mono font-semibold text-[10px] text-background leading-none",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function Brand() {
  return (
    <Link prefetch={false} href="/dashboard" aria-label="Schnorr" className="flex shrink-0 items-center gap-2.5 pr-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" width={22} height={22} className="dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark-white.svg" alt="" width={22} height={22} className="hidden dark:block" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-wordmark.svg" alt="Schnorr" className="hidden h-[12px] w-auto sm:block dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-wordmark-white.svg" alt="Schnorr" className="hidden h-[12px] w-auto dark:sm:block" />
    </Link>
  );
}

function SectionMenu({ group, activeId, pending }: { group: NavGroup; activeId: string | null; pending: number }) {
  const active = groupHasItem(group, activeId);
  const groupPending = group.items.some((item) => item.id === "approvals") ? pending : 0;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-active={active || undefined}
          className={cn(
            "group/section relative flex h-12 items-center gap-1 px-2.5 font-medium text-[13px] text-muted-foreground outline-none transition-colors",
            "hover:text-foreground focus-visible:text-foreground data-[state=open]:text-foreground data-active:text-foreground",
            "after:absolute after:inset-x-2.5 after:-bottom-px after:h-0.5 after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-active:after:opacity-100",
          )}
        >
          {group.label}
          <CountPill count={groupPending} className="ml-0.5" />
          <ChevronDown className="size-3.5 opacity-50 transition-transform group-data-[state=open]/section:rotate-180" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="w-60 p-1.5">
        <DropdownMenuLabel className="eyebrow px-2 pt-1 pb-1.5">{group.label}</DropdownMenuLabel>
        <DropdownMenuGroup>
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeId;
            return (
              <DropdownMenuItem key={item.id} asChild disabled={item.disabled}>
                <Link
                  prefetch={false}
                  href={itemUrl(item)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn("flex items-center gap-2.5 py-2", isActive && "bg-accent text-accent-foreground")}
                >
                  {Icon ? (
                    <span
                      className={cn(
                        "flex size-7 items-center justify-center rounded-md border bg-card",
                        isActive && "border-primary/40 bg-primary/12 text-primary",
                      )}
                    >
                      <Icon className="size-3.5" />
                    </span>
                  ) : null}
                  <span className="flex-1 truncate">{item.title}</span>
                  {item.id === "approvals" ? <CountPill count={pending} /> : null}
                </Link>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileNav({ activeId, pending }: { activeId: string | null; pending: number }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("Open menu")}>
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 overflow-y-auto p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="sr-only">{t("Main navigation")}</SheetTitle>
          <Brand />
        </SheetHeader>
        <nav className="flex flex-col gap-5 px-3 py-4">
          {sidebarItems.map((group) => (
            <div key={group.id} className="flex flex-col gap-0.5">
              <div className="eyebrow px-2 pb-1.5">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activeId;
                return (
                  <Link
                    key={item.id}
                    prefetch={false}
                    href={itemUrl(item)}
                    onClick={() => setOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2 py-2 text-sm text-foreground/85 hover:bg-accent",
                      isActive && "bg-primary/12 text-foreground",
                    )}
                  >
                    {Icon ? <Icon className={cn("size-4", isActive && "text-primary")} /> : null}
                    <span className="flex-1">{item.title}</span>
                    {item.id === "approvals" ? <CountPill count={pending} /> : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

export function TopBar() {
  const path = useCurrentPath();
  const activeId = activeItemId(path);
  const pending = usePendingApprovals();
  const user = useCurrentUser();

  return (
    <header className="sticky top-0 z-40 h-12 shrink-0 border-b bg-background/80 backdrop-blur-xl supports-backdrop-filter:bg-background/65">
      <div className="flex h-full items-center gap-1 px-3 lg:px-5">
        <MobileNav activeId={activeId} pending={pending} />
        <Brand />
        <span aria-hidden className="mx-2 hidden h-5 w-px bg-border lg:block" />
        <nav aria-label={t("Main navigation")} className="hidden h-full items-center lg:flex">
          {sidebarItems.map((group) => (
            <SectionMenu key={group.id} group={group} activeId={activeId} pending={pending} />
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <SearchDialog variant="bar" />
          <div className="hidden md:block">
            <CompanySwitcher compact />
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button asChild variant="ghost" size="icon" className="relative" aria-label={t("Pending approvals")}>
                <Link prefetch={false} href={APPROVALS_URL}>
                  <Bell />
                  {pending > 0 ? (
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-warning ring-2 ring-background" />
                  ) : null}
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {t("Pending approvals")}
              {pending > 0 ? ` · ${pending}` : ""}
            </TooltipContent>
          </Tooltip>
          <NavUser user={user} compact />
        </div>
      </div>
    </header>
  );
}
