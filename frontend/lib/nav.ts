import { LayoutDashboard, PenSquare, CalendarDays, ListChecks, Inbox, Palette, BarChart3, History, Users, CreditCard, Settings, Share2, KanbanSquare, MessageCircle, ShieldCheck, Building2, type LucideIcon } from "lucide-react";
import type { Role } from "./types";

export interface NavItem { href: string; label: string; icon: LucideIcon; roles?: Role[]; group: "Workspace" | "Insights" | "Account" | "Platform" }
export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Today", icon: LayoutDashboard, group: "Workspace" },
  { href: "/compose", label: "Compose", icon: PenSquare, group: "Workspace" },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, group: "Workspace" },
  { href: "/posts", label: "Posts", icon: ListChecks, group: "Workspace" },
  { href: "/social", label: "Social accounts", icon: Share2, group: "Workspace" },
  { href: "/tasks", label: "Tasks", icon: KanbanSquare, group: "Workspace" },
  { href: "/inbox", label: "Inbox", icon: Inbox, group: "Workspace" },
  { href: "/whatsapp", label: "WhatsApp AI", icon: MessageCircle, group: "Workspace" },
  { href: "/brand", label: "Brand brain", icon: Palette, group: "Workspace" },
  { href: "/reports", label: "Reports", icon: BarChart3, roles: ["owner", "manager"], group: "Insights" },
  { href: "/activity", label: "Activity", icon: History, roles: ["owner", "manager"], group: "Insights" },
  { href: "/team", label: "Team", icon: Users, roles: ["owner", "manager"], group: "Account" },
  { href: "/plan", label: "Plan and usage", icon: CreditCard, roles: ["owner"], group: "Account" },
  { href: "/settings", label: "Settings", icon: Settings, group: "Account" },
];

/** The platform console for the super admin. */
export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, group: "Platform" },
  { href: "/admin/accounts", label: "Accounts", icon: Building2, group: "Platform" },
  { href: "/admin/users", label: "People", icon: Users, group: "Platform" },
  { href: "/admin/activity", label: "Activity", icon: ShieldCheck, group: "Platform" },
  { href: "/settings", label: "Settings", icon: Settings, group: "Account" },
];
