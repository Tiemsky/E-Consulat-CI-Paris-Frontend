"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n/locale-provider";
import { EmptyBlock, ErrorBanner, LoadingBlock, PageHeader, Pagination, Panel, inputClass } from "@/components/shared/ui-kit";
import { useApiResource } from "@/hooks/use-api-resource";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

type AuditEntry = {
  key: string;
  action: string;
  target_type: string | null;
  target_key: string | null;
  actor: { name: string; email: string } | null;
  created_at: string;
};

export function AuditLog() {
  const { t, formatDate } = useI18n();
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const debouncedAction = useDebouncedValue(action.trim(), 350);

  const query = new URLSearchParams({ page: String(page) });
  if (debouncedAction) query.set("action", debouncedAction);

  const { data, meta, loading, error, reload } = useApiResource<AuditEntry[]>(`/admin/audit-logs?${query}`);
  const entries = data ?? [];

  return (
    <>
      <PageHeader eyebrow={t("nav.administration")} title={t("admin.audit.title")} />
      <ErrorBanner message={error} onRetry={() => void reload()} />
      <Panel>
        <div className="border-b border-gray-200 px-4 py-4 sm:px-5">
          <input aria-label={t("admin.audit.filter.action")} placeholder={t("admin.audit.filter.action")} value={action} onChange={(event) => { setAction(event.target.value); setPage(1); }} className={`${inputClass} sm:max-w-xs`} />
        </div>
        {loading && !data ? <LoadingBlock /> : null}
        {!loading && !error && entries.length === 0 ? <EmptyBlock message={t("admin.audit.empty")} /> : null}
        {entries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase tracking-[.12em] text-muted-foreground">
                <tr><th scope="col" className="px-5 py-3">{t("ex.table.number")}</th><th className="px-3 py-3">{t("admin.audit.date")}</th><th className="px-3 py-3">{t("admin.audit.action")}</th><th className="px-3 py-3">{t("admin.audit.actor")}</th><th className="px-5 py-3">{t("admin.audit.target")}</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {entries.map((entry, index) => (
                  <tr key={entry.key} className="align-top">
                    <td className="px-5 py-3 tabular-nums text-xs text-muted-foreground">{((meta?.current_page ?? page) - 1) * (meta?.per_page ?? entries.length) + index + 1}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-gray-600">{formatDate(entry.created_at, { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className="px-3 py-3 font-mono text-xs font-semibold text-gray-900">{entry.action}</td>
                    <td className="px-3 py-3 text-gray-800">{entry.actor?.name ?? "—"}<span className="block text-xs text-muted-foreground">{entry.actor?.email}</span></td>
                    <td className="px-5 py-3 text-xs text-gray-600">{entry.target_type}<span className="block font-mono">{entry.target_key}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <Pagination page={meta?.current_page ?? page} lastPage={meta?.last_page ?? 1} onChange={setPage} total={meta?.total} pageSize={meta?.per_page} />
      </Panel>
    </>
  );
}
