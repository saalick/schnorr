// Hermite sidebar navigation.
//
// Entries are intentionally minimal. ARTEX shipped ~20 more nav entries
// (chat, asset-sync, workspace, tool-execution, llm-records, agents, skills,
// tools, mcp, intercept rules, approvals, chat bridges, logs, settings, ...)
// that depend on features which either (a) never fit the Hermite single-shared-
// key multi-tenant model, (b) have no Neon-authed path yet, or (c) require Docker
// to be configured in a way a new user won't have on day one. Hiding them avoids
// dead links. See docs/sidebar-roadmap.md for what's intentionally deferred.
import {
  Bug,
  Globe,
  LayoutDashboard,
  type LucideIcon,
  Network,
  ShieldCheck,
  Target,
} from "lucide-react";

import { t } from "@/i18n";

export type NavBadge = "new" | "soon";

export interface NavSubItem {
  id: string;
  title: string;
  url: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

export interface NavMainLinkItem {
  id: string;
  title: string;
  url: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
  items?: NavSubItem[];
}

export interface NavMainParentItem {
  id: string;
  title: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  items: NavSubItem[];
}

export type NavMainItem = NavMainLinkItem | NavMainParentItem;

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: t("Overview"),
    items: [
      { id: "dashboard", title: t("Dashboard"), url: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    id: 2,
    label: t("Scope"),
    items: [
      { id: "domains", title: t("Websites"), url: "/domains", icon: ShieldCheck },
    ],
  },
  {
    id: 3,
    label: t("Scans"),
    items: [
      { id: "tasks", title: t("Scans"), url: "/function/tasks", icon: Target },
      { id: "findings", title: t("Issues"), url: "/function/findings", icon: Bug },
      { id: "assets", title: t("Assets"), url: "/function/assets", icon: Network },
      { id: "browser", title: t("Live browser"), url: "/function/browser", icon: Globe, badge: "soon" },
    ],
  },
];
