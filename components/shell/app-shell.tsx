"use client";

import { Settings2 } from "lucide-react";
import { ExpressShell, type ShellNavItem, type ShellNavSection } from "@/components/express/express-shell";
import type { UserRole } from "@/lib/roles";

export type NavItem = ShellNavItem;
export type NavSection = ShellNavSection;

type AppShellProps = {
  allowedRoles: readonly UserRole[];
  sections: NavSection[];
  securityHref: string;
  children: React.ReactNode;
};

/** Coquille du personnel (agent, superviseur, administrateur) : même charte Express54 que l'espace usager. */
export function AppShell({ allowedRoles, sections, securityHref, children }: AppShellProps) {
  const withAccount: NavSection[] = [
    ...sections,
    { titleKey: "nav.account", items: [{ href: securityHref, labelKey: "shell.security", icon: Settings2 }] },
  ];
  return (
    <ExpressShell allowedRoles={allowedRoles} sections={withAccount}>
      {children}
    </ExpressShell>
  );
}
