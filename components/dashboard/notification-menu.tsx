"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/auth-api";

type CitizenNotification = {
  id: string;
  title_fr?: string | null;
  body_fr?: string | null;
  read_at?: string | null;
  created_at?: string | null;
};

function formatNotificationDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

export function NotificationMenu({ floating = false }: { floating?: boolean } = {}) {
  const { user, authenticatedRequest } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<CitizenNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");

  const loadUnreadCount = useCallback(async () => {
    try {
      const response = await authenticatedRequest<{ unread_count: number }>("/notifications/unread-count", { method: "GET" });
      setUnreadCount(response.data?.unread_count ?? 0);
    } catch {
      setUnreadCount(0);
    }
  }, [authenticatedRequest]);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response: ApiEnvelope<CitizenNotification[]> = await authenticatedRequest<CitizenNotification[]>("/notifications", { method: "GET" });
      setNotifications(response.data ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Les notifications ne sont pas disponibles.");
    } finally {
      setLoading(false);
    }
  }, [authenticatedRequest]);

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => void loadUnreadCount(), 0);
    return () => window.clearTimeout(timer);
  }, [loadUnreadCount, user]);

  function toggleMenu() {
    const willOpen = !open;
    setOpen(willOpen);
    if (willOpen) void loadNotifications();
  }

  async function markAsRead(notification: CitizenNotification) {
    if (notification.read_at) return;
    setMarkingId(notification.id);
    try {
      const response = await authenticatedRequest<CitizenNotification>(`/notifications/${notification.id}/read`, { method: "POST", body: {} });
      setNotifications((current) => current.map((item) => item.id === notification.id ? response.data ?? { ...item, read_at: new Date().toISOString() } : item));
      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Cette notification n’a pas pu être mise à jour.");
    } finally {
      setMarkingId(null);
    }
  }

  async function markAllAsRead() {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    setError("");
    try {
      await authenticatedRequest<{ marked_count: number }>("/notifications/read-all", { method: "POST", body: {} });
      const readAt = new Date().toISOString();
      setNotifications((current) => current.map((item) => item.read_at ? item : { ...item, read_at: readAt }));
      setUnreadCount(0);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Les notifications n’ont pas pu être mises à jour.");
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="relative">
      <Button type="button" variant="outline" size="icon" aria-label={unreadCount ? `Notifications, ${unreadCount} non lues` : "Notifications"} aria-expanded={open} onClick={toggleMenu} className={floating ? "relative size-12 rounded-full border-0 bg-(--theme-primary) text-white shadow-lg hover:bg-(--theme-primary) hover:brightness-110 hover:text-white" : "relative size-10 rounded-xl border-[#e3e7df] bg-white text-[#52675a]"}>
        <Bell className="size-[18px]" />
        {unreadCount > 0 ? <span className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-[#e8882e] px-1 text-[9px] font-bold leading-none text-white ring-2 ring-[#fffefa]">{unreadCount > 9 ? "9+" : unreadCount}</span> : null}
      </Button>

      {open ? <section aria-label="Notifications récentes" className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-[#e5e9e1] bg-white shadow-[0_18px_50px_-22px_rgba(19,56,37,.35)]">
        <header className="flex items-center justify-between border-b border-[#edf0e9] px-4 py-3.5">
          <div><h2 className="text-sm font-semibold text-[#304638]">Notifications</h2><p className="mt-0.5 text-xs text-muted-foreground">{unreadCount ? `${unreadCount} non lue${unreadCount > 1 ? "s" : ""}` : "Vous êtes à jour"}</p></div>
          <Button type="button" variant="ghost" size="sm" disabled={!unreadCount || markingAll} onClick={() => void markAllAsRead()} className="h-8 gap-1.5 px-2 text-xs font-semibold text-[#267044]">{markingAll ? <LoaderCircle className="size-3.5 animate-spin" /> : <CheckCheck className="size-3.5" />}Tout lire</Button>
        </header>
        {error ? <p role="alert" className="border-b border-[#f0d3cf] bg-[#fff5f3] px-4 py-2.5 text-xs leading-5 text-[#8f342d]">{error}</p> : null}
        <div className="max-h-[min(440px,65vh)] overflow-y-auto">
          {loading ? <div role="status" className="flex items-center justify-center gap-2 px-4 py-10 text-xs font-medium text-[#718074]"><LoaderCircle className="size-4 animate-spin text-[#16824a]" />Chargement des notifications…</div> : null}
          {!loading && notifications.length === 0 ? <p className="px-5 py-10 text-center text-sm text-muted-foreground">Aucune notification pour le moment.</p> : null}
          {!loading ? notifications.map((notification) => <button key={notification.id} type="button" disabled={markingId !== null} onClick={() => void markAsRead(notification)} className={`block w-full border-b border-[#f0f2ed] px-4 py-3 text-left transition last:border-0 hover:bg-[#f8faf7] disabled:cursor-wait ${notification.read_at ? "bg-white" : "bg-[#f5f9f4]"}`}>
            <span className="flex items-start gap-2.5"><span className={`mt-1.5 size-2 shrink-0 rounded-full ${notification.read_at ? "bg-transparent" : "bg-[#26814a]"}`} />
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold leading-5 text-[#344b3b]">{notification.title_fr ?? "Mise à jour de votre démarche"}</span>{notification.body_fr ? <span className="mt-0.5 block text-xs leading-5 text-[#718074]">{notification.body_fr}</span> : null}<span className="mt-1.5 block text-xs text-muted-foreground">{formatNotificationDate(notification.created_at)}</span></span>
              {markingId === notification.id ? <LoaderCircle className="mt-1 size-3.5 shrink-0 animate-spin text-[#16824a]" /> : null}
            </span>
          </button>) : null}
        </div>
      </section> : null}
    </div>
  );
}
