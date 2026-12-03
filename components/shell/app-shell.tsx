"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ComponentType } from "react";
import { LoaderCircle, LogOut, Menu, Settings2, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton } from "@/components/auth/auth-form";
import { LanguageSwitcher, useI18n } from "@/components/i18n/locale-provider";
import { NotificationMenu } from "@/components/dashboard/notification-menu";
import { Button } from "@/components/ui/button";
import { useRoleGuard } from "@/hooks/use-role-guard";
import type { MessageKey } from "@/lib/i18n/messages";
import type { UserRole } from "@/lib/roles";

export type NavItem = {
  href: string;
  labelKey: MessageKey;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  /** Actif uniquement sur l'URL exacte (sinon sur tout le sous-arbre). */
  exact?: boolean;
  badge?: number;
};

export type NavSection = { titleKey: MessageKey; items: NavItem[] };

type AppShellProps = {
  allowedRoles: readonly UserRole[];
  sections: NavSection[];
  securityHref: string;
  children: React.ReactNode;
};

function isActive(pathname: string, item: NavItem): boolean {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AppShell({ allowedRoles, sections, securityHref, children }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { t } = useI18n();
  const allowed = useRoleGuard(allowedRoles);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  if (!allowed || !user) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f8f2] px-4">
        <p role="status" className="inline-flex items-center gap-3 text-sm font-medium text-[#53675b]">
          <LoaderCircle className="size-5 animate-spin text-[#087a43]" aria-hidden="true" />
          {t("shell.session.check")}
        </p>
      </main>
    );
  }

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await signOut();
      router.replace("/login");
    } catch {
      setSignOutError(t("shell.logout.failed"));
    } finally {
      setSigningOut(false);
    }
  }

  const roleKey = `shell.role.${user.role}` as MessageKey;

  return (
    <div className="min-h-screen bg-[#f6f7f2] text-[#263a2d]">
      {menuOpen ? <button aria-label={t("shell.menu.close")} className="fixed inset-0 z-40 bg-[#10291e]/45 lg:hidden" onClick={() => setMenuOpen(false)} /> : null}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col overflow-y-auto bg-[#143d2b] text-white transition-transform lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-6">
          <Link href={sections[0]?.items[0]?.href ?? "/"} className="flex items-center gap-3" onClick={() => setMenuOpen(false)}>
            <span className="relative grid size-11 place-items-center overflow-hidden rounded-2xl bg-white text-[11px] font-black text-[#173c2b]">
              <span className="absolute inset-y-0 left-0 w-1/3 bg-[#f28e2b]" />
              <span className="absolute inset-y-0 right-0 w-1/3 bg-[#13834b]" />
              <span className="relative rounded-full bg-white px-1 py-1">CI</span>
            </span>
            <span className="leading-tight">
              <span className="block text-[16px] font-bold tracking-[-.04em]">e-Consulat</span>
              <span className="mt-1 block text-[9px] font-semibold tracking-[.15em] text-white/55">CÔTE D’IVOIRE · PARIS</span>
            </span>
          </Link>
          <Button variant="ghost" size="icon" aria-label={t("shell.menu.close")} className="text-white hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setMenuOpen(false)}>
            <X className="size-5" />
          </Button>
        </div>

        {sections.map((section) => (
          <nav key={section.titleKey} aria-label={t(section.titleKey)} className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-white/45">{t(section.titleKey)}</p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(pathname, item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${active ? "bg-white/14 text-white shadow-inner" : "text-white/70 hover:bg-white/8 hover:text-white"}`}
                    >
                      <Icon className="size-[18px]" aria-hidden />
                      {t(item.labelKey)}
                      {item.badge ? <span className="ml-auto rounded-full bg-white/12 px-2 py-0.5 text-[11px]">{item.badge}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}

        <div className="mt-auto p-4">
          <div className="mb-3 rounded-2xl border border-white/10 bg-white/[.06] p-3.5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f2a847] text-sm font-bold text-[#25392a]">{user.name.trim().charAt(0).toLocaleUpperCase()}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{user.name}</span>
                <span className="mt-0.5 block truncate text-xs text-white/55">{user.email}</span>
              </span>
            </div>
          </div>
          {signOutError ? <p role="alert" className="mb-2 text-xs text-[#ffd2cc]">{signOutError}</p> : null}
          <AsyncButton type="button" variant="secondary" pending={signingOut} pendingLabel={t("shell.logout.pending")} onClick={() => void handleSignOut()}>
            <span className="inline-flex items-center gap-2"><LogOut className="size-4" aria-hidden="true" />{t("shell.logout")}</span>
          </AsyncButton>
        </div>
      </aside>

      <main className="min-h-screen lg:pl-[270px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#e8e9e1] bg-[#fffefa]/90 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" aria-label={t("shell.menu.open")} className="size-10 rounded-xl border-[#e3e7df] bg-white lg:hidden" onClick={() => setMenuOpen(true)}>
              <Menu className="size-5" />
            </Button>
            <div>
              <p className="hidden text-[10px] font-semibold uppercase tracking-[.14em] text-[#879187] sm:block">{t("shell.consulate")}</p>
              <p className="text-sm font-semibold text-[#263a2d] sm:mt-1">{t(roleKey)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <NotificationMenu />
            <Link href={securityHref} aria-label={t("shell.security")} title={t("shell.security")} className="grid size-10 place-items-center rounded-xl border border-[#e3e7df] bg-white text-[#52675a] transition hover:bg-[#f5f8f3] hover:text-[#176039]">
              <Settings2 className="size-[18px]" />
            </Link>
          </div>
        </header>
        <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-6 sm:px-7 sm:pt-8 lg:px-10 lg:pt-10">{children}</div>
      </main>
    </div>
  );
}
