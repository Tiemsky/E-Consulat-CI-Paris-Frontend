"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, LoaderCircle, LogOut, UserRound } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import type { MessageKey } from "@/lib/i18n/messages";
import type { AuthUser } from "@/lib/auth-api";

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

type UserMenuProps = { user: AuthUser; onSignOut: () => void; signingOut: boolean };

/** Menu du compte : avatar (initiales, l'API ne gère pas de photo), accès au profil et déconnexion. */
export function UserMenu({ user, onSignOut, signingOut }: UserMenuProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector<HTMLButtonElement>("button[aria-haspopup]")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const role = t(`shell.role.${user.role}` as MessageKey);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 items-center gap-3 rounded-full border border-gray-200 bg-white py-1 pl-1 pr-3 transition hover:bg-gray-50"
      >
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-(--theme-primary) text-sm font-bold text-white">{initialsOf(user.name)}</span>
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-40 truncate text-sm font-semibold leading-tight text-gray-900">{user.name}</span>
          <span className="block text-xs leading-tight text-muted-foreground">{role}</span>
        </span>
        <ChevronDown className={`size-4 text-muted-foreground transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        <span className="sr-only">{t("shell.user-menu")}</span>
      </button>
      {open ? (
        <div id={menuId} role="menu" aria-label={t("shell.user-menu")} className="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
          <div className="border-b border-gray-100 px-4 py-3">
            <p className="truncate text-sm font-semibold text-gray-900">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <p className="mt-1 text-xs font-medium text-(--theme-primary)">{role}</p>
          </div>
          <Link role="menuitem" href="/dashboard/security" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3 px-4 text-sm text-gray-800 hover:bg-gray-50">
            <UserRound className="size-4" aria-hidden="true" />{t("shell.profile")}
          </Link>
          <button role="menuitem" type="button" disabled={signingOut} onClick={onSignOut} className="flex min-h-11 w-full items-center gap-3 border-t border-gray-100 px-4 text-left text-sm text-red-700 hover:bg-red-50 disabled:opacity-60">
            {signingOut ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <LogOut className="size-4" aria-hidden="true" />}{t(signingOut ? "shell.logout.pending" : "shell.logout")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
