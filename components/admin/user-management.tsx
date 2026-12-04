"use client";

import Link from "next/link";
import { useState } from "react";
import { LoaderCircle, MailPlus, Search, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorBanner, LoadingBlock, PageHeader, Pagination, Panel, SuccessBanner, inputClass } from "@/components/shared/ui-kit";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { AuthApiError } from "@/lib/auth-api";
import type { MessageKey } from "@/lib/i18n/messages";
import { type UserRole } from "@/lib/roles";

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  email_verified: boolean;
  created_at: string | null;
};

const roles: UserRole[] = ["citizen", "agent", "supervisor", "consular_admin"];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2)).toUpperCase();
}

export function UserManagement() {
  const { user: currentUser, authenticatedRequest } = useAuth();
  const { t, formatDate } = useI18n();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  const query = new URLSearchParams({ page: String(page), per_page: String(pageSize) });
  if (debouncedSearch) query.set("search", debouncedSearch);
  if (role) query.set("role", role);
  if (status) query.set("status", status);

  const { data, meta, loading, error, reload } = useApiResource<AdminUser[]>(`/admin/users?${query}`);
  const [pending, setPending] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);

  function changeFilter(update: () => void) {
    update();
    setPage(1);
  }

  async function mutate(id: number, task: () => Promise<unknown>, success: string) {
    setPending(id);
    setActionError("");
    setMessage("");
    try {
      await task();
      setMessage(success);
      await reload();
    } catch (caught) {
      setActionError(caught instanceof AuthApiError || caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(null);
    }
  }

  const users = data ?? [];
  const firstNumber = ((meta?.current_page ?? page) - 1) * (meta?.per_page ?? pageSize);

  return (
    <>
      <PageHeader
        eyebrow={t("nav.administration")}
        title={t("admin.users.title")}
        description={t("admin.users.intro")}
        action={<Link href="/admin/invitations" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-(--theme-primary) px-4 text-sm font-semibold text-white hover:opacity-90"><MailPlus className="size-4" aria-hidden />{t("admin.users.go-invitations")}</Link>}
      />
      <ErrorBanner message={error || actionError} onRetry={error ? () => void reload() : undefined} />
      <SuccessBanner message={message} />

      <Panel>
        <div className="grid gap-3 border-b border-gray-200 px-4 py-4 sm:grid-cols-[1fr_190px_170px] sm:px-5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input aria-label={t("admin.users.search")} type="search" placeholder={t("admin.users.search")} value={search} maxLength={100} onChange={(event) => changeFilter(() => setSearch(event.target.value))} className={`${inputClass} pl-10 pr-11 [&::-webkit-search-cancel-button]:hidden`} />
            {search ? <button type="button" aria-label={t("staff.search.clear")} onClick={() => changeFilter(() => setSearch(""))} className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-gray-900"><X className="size-4" aria-hidden /></button> : null}
          </div>
          <select aria-label={t("admin.users.role")} value={role} onChange={(event) => changeFilter(() => setRole(event.target.value))} className={inputClass}>
            <option value="">{t("admin.users.role")} : {t("common.all")}</option>
            {roles.map((item) => <option key={item} value={item}>{t(`role.${item}` as MessageKey)}</option>)}
          </select>
          <select aria-label={t("admin.users.filter.status")} value={status} onChange={(event) => changeFilter(() => setStatus(event.target.value))} className={inputClass}>
            <option value="">{t("admin.users.status")} : {t("common.all")}</option>
            <option value="active">{t("admin.users.status.active")}</option>
            <option value="suspended">{t("admin.users.status.suspended")}</option>
          </select>
        </div>

        {loading && !data ? <LoadingBlock /> : null}
        {!loading && !error && users.length === 0 ? <p className="px-4 py-10 text-center text-sm text-muted-foreground">{t("common.empty")}</p> : null}
        {users.length > 0 ? (
          <div className="overflow-x-auto" role="region" tabIndex={0} aria-label={t("admin.users.title")}>
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-600">
                <tr>
                  <th scope="col" className="px-4 py-3">{t("ex.table.number")}</th>
                  <th scope="col" className="px-3 py-3">{t("admin.users.col.user")}</th>
                  <th scope="col" className="px-3 py-3">{t("admin.users.col.role")}</th>
                  <th scope="col" className="px-3 py-3">{t("admin.users.col.status")}</th>
                  <th scope="col" className="px-3 py-3">{t("admin.users.col.joined")}</th>
                  <th scope="col" className="px-3 py-3 text-right">{t("admin.users.col.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {users.map((account, index) => {
                  const isSelf = account.email === currentUser?.email;
                  const busy = pending === account.id;
                  return (
                    <tr key={account.id} className="align-middle transition hover:bg-gray-50">
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">{firstNumber + index + 1}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-theme-tint text-sm font-bold text-theme-icon">{initialsOf(account.name)}</span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900">{account.name}{isSelf ? <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">{t("admin.users.self")}</span> : null}</p>
                            <p className="truncate text-xs text-muted-foreground">{account.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          aria-label={`${t("admin.users.role")} - ${account.name}`}
                          value={account.role}
                          disabled={isSelf || busy}
                          onChange={(event) => void mutate(account.id, () => authenticatedRequest(`/admin/users/${account.id}/role`, { method: "PUT", body: { role: event.target.value } }), t("common.save"))}
                          className="h-10 w-60 rounded-md border border-input bg-white px-2.5 text-sm disabled:bg-gray-50"
                        >
                          {roles.map((item) => <option key={item} value={item}>{t(`role.${item}` as MessageKey)}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${account.is_active ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-gray-300 bg-gray-50 text-gray-700"}`}>
                          <span aria-hidden="true" className={`size-1.5 rounded-full ${account.is_active ? "bg-emerald-600" : "bg-gray-500"}`} />{account.is_active ? t("admin.users.active") : t("admin.users.suspended")}
                        </span>
                        <p className="mt-1 text-xs text-muted-foreground">{account.email_verified ? t("admin.users.verified") : t("admin.users.unverified")}</p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-gray-600">{account.created_at ? formatDate(account.created_at) : "-"}</td>
                      <td className="px-3 py-3 text-right">
                        {isSelf || !["agent", "supervisor"].includes(account.role) ? <span className="text-xs text-muted-foreground">{t("admin.users.locked")}</span> : (
                          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => account.is_active ? setSuspendTarget(account) : void mutate(account.id, () => authenticatedRequest(`/admin/users/${account.id}/status`, { method: "PATCH", body: { is_active: true } }), t("common.save"))}>
                            {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
                            {account.is_active ? t("admin.users.suspend") : t("admin.users.activate")}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
        <Pagination page={meta?.current_page ?? page} lastPage={meta?.last_page ?? 1} onChange={setPage} total={meta?.total} pageSize={meta?.per_page ?? pageSize} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </Panel>

      <ConfirmDialog
        open={suspendTarget !== null}
        message={t("admin.users.confirm.suspend")}
        confirmLabel={t("admin.users.suspend")}
        onCancel={() => setSuspendTarget(null)}
        onConfirm={() => {
          const target = suspendTarget;
          setSuspendTarget(null);
          if (target) void mutate(target.id, () => authenticatedRequest(`/admin/users/${target.id}/status`, { method: "PATCH", body: { is_active: false } }), t("common.save"));
        }}
      />
    </>
  );
}
