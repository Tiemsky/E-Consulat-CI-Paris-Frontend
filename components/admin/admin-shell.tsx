"use client";

import { LayoutDashboard, MailPlus, ScrollText, Settings, UsersRound } from "lucide-react";
import { AppShell, type NavSection } from "@/components/shell/app-shell";

const sections: NavSection[] = [
  {
    titleKey: "nav.administration",
    items: [
      { href: "/admin", labelKey: "nav.overview", icon: LayoutDashboard, exact: true },
      { href: "/admin/users", labelKey: "nav.users", icon: UsersRound },
      { href: "/admin/invitations", labelKey: "nav.invitations", icon: MailPlus },
      { href: "/admin/services", labelKey: "nav.services", icon: Settings },
      { href: "/admin/audit-logs", labelKey: "nav.audit", icon: ScrollText },
    ],
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <AppShell allowedRoles={["consular_admin"]} sections={sections} securityHref="/profile">
      {children}
    </AppShell>
  );
}
