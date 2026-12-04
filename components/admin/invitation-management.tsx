"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Clock, LoaderCircle, Mail, MailPlus, RefreshCw, ShieldCheck, UserCog, UsersRound, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorBanner, LoadingBlock, PageHeader, Pagination, Panel, SuccessBanner, inputClass } from "@/components/shared/ui-kit";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { AuthApiError } from "@/lib/auth-api";
import type { MessageKey } from "@/lib/i18n/messages";

type Invitation = {
  key: string;
  email: string;
  role: "agent" | "supervisor" | "consular_admin";
  invited_by: { name: string; email: string } | null;
  expires_at: string;
  accepted_at: string | null;
  status: "pending" | "accepted" | "expired";
  created_at: string | null;
};

const inviteRoles = [
  { value: "agent", icon: UserCog, badge: "bg-blue-50 text-blue-800" },
  { value: "supervisor", icon: ShieldCheck, badge: "bg-emerald-50 text-emerald-800" },
  { value: "consular_admin", icon: UsersRound, badge: "bg-amber-50 text-amber-900" },
] as const;
const tabs = ["pending", "accepted", "expired"] as const;

export function InvitationManagement() {
  const { authenticatedRequest } = useAuth();
  const { t, formatDate } = useI18n();
  const [tab, setTab] = useState<(typeof tabs)[number]>("pending");
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useApiResource<Invitation[]>(`/admin/invitations?status=${tab}&page=${page}`);
  const [formOpen, setFormOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof inviteRoles)[number]["value"]>("agent");
  const [pending, setPending] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<Invitation | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (formOpen && !dialog.open) dialog.showModal();
    if (!formOpen && dialog.open) dialog.close();
  }, [formOpen]);

  async function send(address: string, assigned: string) {
    return authenticatedRequest("/admin/invitations", { method: "POST", body: { email: address.trim(), role: assigned } });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("form");
    setFormError("");
    try {
      await send(email, role);
      setMessage(t("inv.sent", { email: email.trim().toLowerCase() }));
      setEmail("");
      setFormOpen(false);
      setTab("pending");
      setPage(1);
      await reload();
    } catch (caught) {
      setFormError(caught instanceof AuthApiError || caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(null);
    }
  }

  async function resend(invitation: Invitation) {
    setPending(invitation.key);
    setActionError("");
    setMessage("");
    try {
      await send(invitation.email, invitation.role);
      setMessage(t("inv.sent", { email: invitation.email }));
      await reload();
    } catch (caught) {
      setActionError(caught instanceof AuthApiError || caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(null);
    }
  }

  async function revoke(invitation: Invitation) {
    setPending(invitation.key);
    setActionError("");
    setMessage("");
    try {
      await authenticatedRequest(`/admin/invitations/${invitation.key}`, { method: "DELETE" });
      setMessage(t("inv.revoked"));
      await reload();
    } catch (caught) {
      setActionError(caught instanceof AuthApiError || caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(null);
    }
  }

  const invitations = data ?? [];
  const firstNumber = ((meta?.current_page ?? page) - 1) * (meta?.per_page ?? 20);

  return (
    <>
      <PageHeader
        eyebrow={t("nav.administration")}
        title={t("inv.title")}
        description={t("inv.intro")}
        action={<Button type="button" onClick={() => { setFormError(""); setFormOpen(true); }} className="h-11 gap-2 rounded-lg px-4"><MailPlus className="size-4" aria-hidden />{t("inv.new")}</Button>}
      />
      <ErrorBanner message={error || actionError} onRetry={error ? () => void reload() : undefined} />
      <SuccessBanner message={message} />

      <div role="tablist" aria-label={t("inv.title")} className="mb-4 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => { setTab(item); setPage(1); }} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${tab === item ? "border-transparent bg-(--theme-primary) text-white" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"}`}>{t(`inv.tab.${item}` as MessageKey)}</button>
        ))}
      </div>

      <Panel>
        {loading && !data ? <LoadingBlock /> : null}
        {!loading && !error && invitations.length === 0 ? <p className="px-4 py-10 text-center text-sm text-muted-foreground">{t(`inv.empty.${tab}` as MessageKey)}</p> : null}
        {invitations.length > 0 ? (
          <div className="overflow-x-auto" role="region" tabIndex={0} aria-label={t("inv.title")}>
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-600">
                <tr>
                  <th scope="col" className="px-4 py-3">{t("ex.table.number")}</th>
                  <th scope="col" className="px-3 py-3">{t("inv.col.email")}</th>
                  <th scope="col" className="px-3 py-3">{t("inv.col.role")}</th>
                  <th scope="col" className="px-3 py-3">{t("inv.col.invited-by")}</th>
                  <th scope="col" className="px-3 py-3">{t(tab === "accepted" ? "inv.col.accepted" : "inv.col.expires")}</th>
                  {tab !== "accepted" ? <th scope="col" className="px-3 py-3 text-right">{t("inv.col.actions")}</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invitations.map((invitation, index) => (
                  <tr key={invitation.key} className="align-middle hover:bg-gray-50">
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">{firstNumber + index + 1}</td>
                    <td className="px-3 py-3 font-medium text-gray-900">{invitation.email}</td>
                    <td className="px-3 py-3">{t(`role.${invitation.role}` as MessageKey)}</td>
                    <td className="px-3 py-3 text-gray-700">{invitation.invited_by?.name ?? "-"}<span className="block text-xs text-muted-foreground">{t("inv.col.sent")} {invitation.created_at ? formatDate(invitation.created_at) : "-"}</span></td>
                    <td className="whitespace-nowrap px-3 py-3 text-gray-700">{formatDate(tab === "accepted" ? invitation.accepted_at : invitation.expires_at, { dateStyle: "short", timeStyle: "short" })}</td>
                    {tab !== "accepted" ? (
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="outline" size="sm" disabled={pending === invitation.key} onClick={() => void resend(invitation)}>{pending === invitation.key ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" aria-hidden />}{t("inv.resend")}</Button>
                          <Button type="button" variant="outline" size="sm" disabled={pending === invitation.key} onClick={() => setRevokeTarget(invitation)}>{t("inv.revoke")}</Button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <Pagination page={meta?.current_page ?? page} lastPage={meta?.last_page ?? 1} onChange={setPage} total={meta?.total} pageSize={meta?.per_page} />
      </Panel>

      <dialog ref={dialogRef} aria-labelledby="invite-title" onCancel={(event) => { event.preventDefault(); setFormOpen(false); }} onClose={() => setFormOpen(false)} className="m-auto w-[min(94vw,560px)] rounded-2xl border-0 p-0 shadow-2xl backdrop:bg-gray-900/50">
        <form onSubmit={(event) => void submit(event)} className="space-y-5 p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800"><Clock className="size-3.5" aria-hidden />{t("inv.validity")}</span>
              <h2 id="invite-title" className="text-xl font-bold text-gray-900">{t("inv.form.title")}</h2>
              <p className="text-sm text-muted-foreground">{t("inv.form.help")}</p>
            </div>
            <button type="button" onClick={() => setFormOpen(false)} aria-label={t("inv.form.cancel")} className="grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-gray-100"><X className="size-5" aria-hidden /></button>
          </div>
          {formError ? <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><CheckCircle2 className="hidden" aria-hidden />{formError}</p> : null}
          <div className="space-y-1.5">
            <label htmlFor="invite-email" className="block text-sm font-semibold text-gray-800">{t("inv.form.email")} <span aria-hidden className="text-red-600">*</span></label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input id="invite-email" type="email" required maxLength={254} autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t("inv.form.email.placeholder")} className={`${inputClass} pl-10`} />
            </div>
          </div>
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-semibold text-gray-800">{t("inv.form.role")} <span aria-hidden className="text-red-600">*</span></legend>
            {inviteRoles.map((item) => (
              <label key={item.value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${role === item.value ? "border-(--theme-primary) bg-theme-tint" : "border-gray-200 bg-white hover:bg-gray-50"}`}>
                <input type="radio" name="invite-role" value={item.value} checked={role === item.value} onChange={() => setRole(item.value)} className="mt-1" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold text-gray-900">{t(`role.${item.value}` as MessageKey)}</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.badge}`}>{t(`inv.scope.${item.value}` as MessageKey)}</span></span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{t(`inv.role.${item.value}` as MessageKey)}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} className="h-11 rounded-lg px-4">{t("inv.form.cancel")}</Button>
            <Button type="submit" disabled={pending === "form"} className="h-11 gap-2 rounded-lg px-4">{pending === "form" ? <LoaderCircle className="size-4 animate-spin" /> : <MailPlus className="size-4" aria-hidden />}{t("inv.form.send")}</Button>
          </div>
        </form>
      </dialog>

      <ConfirmDialog
        open={revokeTarget !== null}
        message={t("inv.confirm.revoke")}
        confirmLabel={t("inv.revoke")}
        onCancel={() => setRevokeTarget(null)}
        onConfirm={() => { const target = revokeTarget; setRevokeTarget(null); if (target) void revoke(target); }}
      />
    </>
  );
}
