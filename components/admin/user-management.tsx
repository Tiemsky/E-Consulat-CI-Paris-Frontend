"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, UserPlus } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyBlock, ErrorBanner, Field, LoadingBlock, PageHeader, Pagination, Panel, SuccessBanner, inputClass } from "@/components/shared/ui-kit";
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
};

const roles: UserRole[] = ["citizen", "agent", "supervisor", "consular_admin"];

export function UserManagement() {
  const { user: currentUser, authenticatedRequest } = useAuth();
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  const query = new URLSearchParams({ page: String(page) });
  if (debouncedSearch) query.set("search", debouncedSearch);
  if (role) query.set("role", role);

  const { data, meta, loading, error, reload } = useApiResource<AdminUser[]>(`/admin/users?${query}`);
  const [pending, setPending] = useState<number | "invite" | null>(null);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);
  const [invite, setInvite] = useState({ name: "", email: "", role: "agent" });

  async function mutate(id: number | "invite", task: () => Promise<unknown>, success: string) {
    setPending(id);
    setActionError("");
    setMessage("");
    try {
      await task();
      setMessage(success);
      await reload();
      return true;
    } catch (caught) {
      setActionError(caught instanceof AuthApiError || caught instanceof Error ? caught.message : t("common.error"));
      return false;
    } finally {
      setPending(null);
    }
  }

  async function submitInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await mutate("invite", () => authenticatedRequest("/admin/users", { method: "POST", body: invite }), t("admin.users.invited"));
    if (ok) setInvite({ name: "", email: "", role: "agent" });
  }

  const users = data ?? [];

  return (
    <>
      <PageHeader eyebrow={t("nav.administration")} title={t("admin.users.title")} />
      <ErrorBanner message={error || actionError} onRetry={error ? () => void reload() : undefined} />
      <SuccessBanner message={message} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <div className="grid gap-3 border-b border-gray-200 px-4 py-4 sm:grid-cols-[1fr_200px] sm:px-5">
            <input aria-label={t("admin.users.search")} type="search" placeholder={t("admin.users.search")} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className={inputClass} />
            <select aria-label={t("admin.users.role")} value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }} className={inputClass}>
              <option value="">{t("common.all")}</option>
              {roles.map((item) => <option key={item} value={item}>{t(`role.${item}` as MessageKey)}</option>)}
            </select>
          </div>
          {loading && !data ? <LoadingBlock /> : null}
          {!loading && !error && users.length === 0 ? <EmptyBlock message={t("common.empty")} /> : null}
          <ul className="divide-y divide-gray-200">
            {users.map((account, index) => {
              const isSelf = account.email === currentUser?.email;
              return (
                <li key={account.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                  <span className="w-10 shrink-0 text-sm tabular-nums text-muted-foreground" aria-label={t("ex.table.number")}>{((meta?.current_page ?? page) - 1) * (meta?.per_page ?? users.length) + index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">{account.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{account.email}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{account.email_verified ? t("admin.users.verified") : t("admin.users.unverified")} · {account.is_active ? t("admin.users.active") : t("admin.users.suspended")}</p>
                  </div>
                  <select
                    aria-label={`${t("admin.users.role")} — ${account.name}`}
                    value={account.role}
                    disabled={isSelf || pending === account.id}
                    onChange={(event) => void mutate(account.id, () => authenticatedRequest(`/admin/users/${account.id}/role`, { method: "PUT", body: { role: event.target.value } }), t("common.save"))}
                    className={`${inputClass} sm:w-52`}
                  >
                    {roles.map((item) => <option key={item} value={item}>{t(`role.${item}` as MessageKey)}</option>)}
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSelf || pending === account.id}
                    onClick={() => account.is_active ? setSuspendTarget(account) : void mutate(account.id, () => authenticatedRequest(`/admin/users/${account.id}/status`, { method: "PATCH", body: { is_active: true } }), t("common.save"))}
                  >
                    {pending === account.id ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
                    {account.is_active ? t("admin.users.suspend") : t("admin.users.activate")}
                  </Button>
                </li>
              );
            })}
          </ul>
          <Pagination page={meta?.current_page ?? page} lastPage={meta?.last_page ?? 1} onChange={setPage} total={meta?.total} pageSize={meta?.per_page} />
        </Panel>

        <Panel>
          <form onSubmit={(event) => void submitInvite(event)} className="space-y-3 p-5">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-gray-900"><UserPlus className="size-4" aria-hidden />{t("admin.users.invite")}</h2>
            <Field label={t("admin.users.name")} htmlFor="invite-name"><input id="invite-name" required maxLength={150} autoComplete="off" value={invite.name} onChange={(event) => setInvite({ ...invite, name: event.target.value })} className={inputClass} /></Field>
            <Field label={t("admin.users.email")} htmlFor="invite-email"><input id="invite-email" type="email" required maxLength={254} autoComplete="off" value={invite.email} onChange={(event) => setInvite({ ...invite, email: event.target.value })} className={inputClass} /></Field>
            <Field label={t("admin.users.role")} htmlFor="invite-role">
              <select id="invite-role" value={invite.role} onChange={(event) => setInvite({ ...invite, role: event.target.value })} className={inputClass}>
                <option value="agent">{t("role.agent")}</option>
                <option value="supervisor">{t("role.supervisor")}</option>
              </select>
            </Field>
            <Button type="submit" disabled={pending !== null} className="h-10 w-full rounded-xl">{pending === "invite" ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("admin.users.invite")}</Button>
          </form>
        </Panel>
      </div>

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
