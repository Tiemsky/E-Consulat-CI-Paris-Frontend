"use client";

import { CalendarClock, CalendarDays, ClipboardList, LayoutDashboard, Users } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { AppShell, type NavSection } from "@/components/shell/app-shell";

export function StaffShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const sections: NavSection[] = [
    {
      titleKey: "nav.workspace",
      items: [
        { href: "/staff", labelKey: "nav.overview", icon: LayoutDashboard, exact: true },
        { href: "/staff/applications", labelKey: "nav.queue", icon: ClipboardList },
        { href: "/staff/appointments", labelKey: "nav.appointments", icon: CalendarDays },
      ],
    },
  ];

  if (user?.role === "supervisor") {
    sections.push({
      titleKey: "nav.administration",
      items: [
        { href: "/staff/slots", labelKey: "nav.slots", icon: CalendarClock },
        { href: "/staff/team", labelKey: "nav.team", icon: Users },
      ],
    });
  }

  return (
    <AppShell allowedRoles={["agent", "supervisor"]} sections={sections} securityHref="/dashboard/security">
      {children}
    </AppShell>
  );
}
