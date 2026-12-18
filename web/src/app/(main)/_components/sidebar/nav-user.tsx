"use client";

import * as React from "react";

import { EllipsisVertical, KeyRound, LogOut, Monitor, Moon, Settings, Sun, UserRound } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { t } from "@/i18n";
import { signOut } from "@/lib/api-fetch";
import { persistPreference } from "@/lib/preferences/preferences-storage";
import type { ThemeMode } from "@/lib/preferences/theme";
import { cn } from "@/lib/utils";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { ChangePasswordDialog } from "./change-password-dialog";
import { LayoutControls } from "./layout-controls";

const THEME_MODES = [
  { value: "light", label: t("Light"), icon: Sun },
  { value: "dark", label: t("Dark"), icon: Moon },
  { value: "system", label: t("System"), icon: Monitor },
] as const;

export function NavUser({
  user,
  compact = false,
}: {
  readonly user: {
    readonly name: string;
    readonly email: string;
    readonly avatar: string;
  };
  readonly compact?: boolean;
}) {
  const { isMobile } = useSidebar();
  const [pwOpen, setPwOpen] = React.useState(false);
  const [prefsOpen, setPrefsOpen] = React.useState(false);
  // Set by the Preferences item. The panel opens only once the menu has closed
  // (onCloseAutoFocus): opened earlier, the menu's own closing click and focus
  // return count as an interaction outside the panel and close it again.
  const openingPrefs = React.useRef(false);
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);

  function handleThemeMode(value: string) {
    const mode = value as ThemeMode;
    setThemeMode(mode);
    void persistPreference("theme_mode", mode);
  }

  function handleLogout() {
    // Revokes the session, clears the token and cookie, then a hard navigation
    // to /login so the route guard reads the cleared cookie.
    void signOut();
  }

  const compactTrigger = (
    <button
      type="button"
      aria-label={user.name}
      className="ml-0.5 flex size-8 items-center justify-center rounded-full outline-none ring-offset-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:ring-2 data-[state=open]:ring-primary/60"
    >
      <Avatar className="size-7 rounded-full border border-border">
        <AvatarImage src={user.avatar || undefined} alt={user.name} />
        <AvatarFallback className="rounded-full bg-primary/15 font-mono font-semibold text-[11px] text-primary">
          {(user.name.trim()[0] ?? "?").toUpperCase()}
        </AvatarFallback>
      </Avatar>
    </button>
  );

  const menu = (
    <DropdownMenu>
      <LayoutControls
        open={prefsOpen}
        onOpenChange={setPrefsOpen}
        side={compact ? "bottom" : isMobile ? "top" : "right"}
      >
        <DropdownMenuTrigger asChild>
          {compact ? (
            compactTrigger
          ) : (
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg grayscale">
                <AvatarImage src={user.avatar || undefined} alt={user.name} />
                <AvatarFallback className="rounded-lg">
                  <UserRound className="size-4" />
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                <span className="truncate text-muted-foreground text-xs">{user.email}</span>
              </div>
              <EllipsisVertical className="ml-auto size-4" />
            </SidebarMenuButton>
          )}
        </DropdownMenuTrigger>
      </LayoutControls>
      <DropdownMenuContent
        className={cn(compact ? "w-60" : "w-(--radix-dropdown-menu-trigger-width) min-w-56", "rounded-lg")}
        side={compact || isMobile ? "bottom" : "right"}
        align="end"
        sideOffset={4}
        onCloseAutoFocus={(e) => {
          if (openingPrefs.current) {
            e.preventDefault();
            openingPrefs.current = false;
            setPrefsOpen(true);
          }
        }}
      >
        <DropdownMenuLabel className="p-0 font-normal">
          <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
            <Avatar className="h-8 w-8 rounded-lg">
              <AvatarImage src={user.avatar || undefined} alt={user.name} />
              <AvatarFallback className="rounded-lg">
                <UserRound className="size-4" />
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{user.name}</span>
              <span className="truncate text-muted-foreground text-xs">{user.email}</span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            openingPrefs.current = true;
          }}
        >
          <Settings />
          {t("Preferences")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-muted-foreground text-xs">{t("Theme Mode")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={themeMode} onValueChange={handleThemeMode}>
          {THEME_MODES.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setPwOpen(true)}>
          <KeyRound />
          {t("Change password")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
          <LogOut />
          {t("Sign out")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  if (compact) {
    return (
      <>
        {menu}
        <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
      </>
    );
  }
  return (
    <SidebarMenu>
      <SidebarMenuItem>{menu}</SidebarMenuItem>
      <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
    </SidebarMenu>
  );
}
