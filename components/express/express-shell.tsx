"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { FileText, Home, LayoutGrid, LoaderCircle, LogOut, Menu, User, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { NotificationMenu } from "@/components/dashboard/notification-menu";
import { LanguageSwitcher, useI18n } from "@/components/i18n/locale-provider";
import { useRoleGuard } from "@/hooks/use-role-guard";

const navigation = [
  { href: "/dashboard", labelKey: "ex.sidebar.home", icon: Home, exact: true },
  { href: "/dashboard/services", labelKey: "ex.sidebar.services", icon: LayoutGrid, exact: false },
  { href: "/dashboard/applications", labelKey: "ex.sidebar.applications", icon: FileText, exact: false },
  { href: "/dashboard/security", labelKey: "ex.sidebar.profile", icon: User, exact: false },
] as const;

/**
 * Coquille de l'espace usager, reprise d'Express54 : barre latérale fixe de 288 px en dégradé
 * (couleur primaire du thème), carte logo, « MENU PRINCIPAL », langue, déconnexion, et zone de
 * contenu défilante (1400 px max). Sur mobile la barre latérale devient un tiroir.
 */
export function ExpressShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { t } = useI18n();
  const allowed = useRoleGuard(["citizen"]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (!allowed || !user) {
    return (
      <main className="ex-app grid min-h-screen place-items-center bg-gray-50 px-4">
        <p role="status" className="inline-flex items-center gap-3 text-sm font-medium text-gray-600">
          <LoaderCircle className="size-5 animate-spin text-theme-icon" aria-hidden="true" />
          {t("shell.session.check")}
        </p>
      </main>
    );
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="ex-app flex h-screen overflow-hidden bg-gray-50 text-gray-800">
      {menuOpen ? <button type="button" aria-label={t("shell.menu.close")} className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMenuOpen(false)} /> : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col text-white shadow-xl transition-transform duration-300 lg:static lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
        style={{ background: "linear-gradient(to bottom, var(--theme-sidebar-bg), color-mix(in srgb, var(--theme-sidebar-bg) 70%, black))" }}
      >
        <div className="flex items-center justify-between p-5">
          <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="block w-full rounded-xl bg-white p-3 shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo-ci.png" alt="Consulat général de Côte d’Ivoire à Paris" className="mx-auto h-12 w-auto object-contain" />
          </Link>
          <button type="button" aria-label={t("shell.menu.close")} className="ml-3 rounded-lg p-2 hover:bg-white/10 lg:hidden" onClick={() => setMenuOpen(false)}>
            <X className="size-5" />
          </button>
        </div>

        <nav aria-label={t("ex.sidebar.mainMenu")} className="custom-scrollbar flex-1 overflow-y-auto px-4 py-2">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-white/60">{t("ex.sidebar.mainMenu")}</p>
          <ul className="space-y-1">
            {navigation.map((item) => {
              const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200 ${active ? "bg-white/20 shadow-sm" : "text-white/85 hover:bg-white/10"}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    {t(item.labelKey)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-white/15 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-theme-icon">{user.name.trim().charAt(0).toLocaleUpperCase("fr-FR")}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-white/65">{user.email}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-white/90 transition hover:bg-white/10 disabled:opacity-60"
          >
            {signingOut ? <LoaderCircle className="size-5 animate-spin" /> : <LogOut className="size-5" aria-hidden="true" />}
            {t("ex.auth.logout")}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 shadow-sm sm:px-6">
          <button type="button" aria-label={t("shell.menu.open")} className="rounded-lg p-2 text-gray-700 hover:bg-gray-100 lg:hidden" onClick={() => setMenuOpen(true)}>
            <Menu className="size-6" />
          </button>
          <span className="hidden text-sm font-medium text-gray-500 lg:block">{t("ex.home.banner")}</span>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <NotificationMenu />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

/** Titre de page à la manière d'Express54 : dégradé du thème, barres de couleur dessous. */
export function ExpressPageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-8 text-center">
      <h1 className="text-theme-gradient text-3xl font-bold sm:text-4xl">{title}</h1>
      <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
        <span className="bg-theme-bar h-1 w-16 rounded-full" />
        <span className="bg-theme-bar-secondary h-1 w-6 rounded-full" />
      </div>
      {subtitle ? <p className="mt-4 text-gray-600">{subtitle}</p> : null}
    </div>
  );
}
