"use client";

import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, RotateCcw, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { AreaChart, RankedBars } from "@/components/shared/charts";
import { EmptyBlock, ErrorBanner, LoadingBlock, PageHeader, Pagination, Panel, inputClass } from "@/components/shared/ui-kit";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { auditDomains, describeAuditAction, type AuditEntry } from "@/lib/audit";
import type { MessageKey } from "@/lib/i18n/messages";

type AuditSummary = { timeseries: Array<{ date: string; total: number }>; by_domain: Array<{ domain: string; total: number }>; total: number };

function JsonBlock({ title, value }: { title: string; value: Record<string, unknown> | null }) {
  const { t } = useI18n();
  return (
    <div className="min-w-0">
      <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-600">{title}</h3>
      {value && Object.keys(value).length > 0 ? (
        <pre className="max-h-72 overflow-auto rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-800">{JSON.stringify(value, null, 2)}</pre>
      ) : <p className="rounded-lg bg-gray-50 p-3 text-xs text-muted-foreground">{t("audit.detail.none")}</p>}
    </div>
  );
}

export function AuditLog() {
  const { t, formatDate } = useI18n();
  const { authenticatedDownload } = useAuth();
  const [domain, setDomain] = useState("");
  const [actor, setActor] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [detail, setDetail] = useState<AuditEntry | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const debouncedActor = useDebouncedValue(actor.trim(), 350);

  const filters = new URLSearchParams();
  if (domain) filters.set("domain", domain);
  if (debouncedActor) filters.set("q", debouncedActor);
  if (from) filters.set("from", from);
  if (to) filters.set("to", to);
  const query = new URLSearchParams(filters);
  query.set("page", String(page));
  query.set("per_page", String(pageSize));

  const { data, meta, loading, error, reload } = useApiResource<AuditEntry[]>(`/admin/audit-logs?${query}`);
  const summary = useApiResource<AuditSummary>("/admin/audit-logs/summary");
  const entries = data ?? [];
  const firstNumber = ((meta?.current_page ?? page) - 1) * (meta?.per_page ?? pageSize);
  const dateRangeInvalid = from !== "" && to !== "" && to < from;
  const hasFilters = domain !== "" || actor !== "" || from !== "" || to !== "";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (detail && !dialog.open) dialog.showModal();
    if (!detail && dialog.open) dialog.close();
  }, [detail]);

  function change(update: () => void) {
    update();
    setPage(1);
  }

  async function exportCsv() {
    setExporting(true);
    setExportError("");
    try {
      const blob = await authenticatedDownload(`/admin/audit-logs/export?${filters}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `journal-audit-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError(t("audit.export.failed"));
    } finally {
      setExporting(false);
    }
  }

  const volume = (summary.data?.timeseries ?? []).map((point) => ({ label: formatDate(point.date, { day: "numeric", month: "short" }), value: point.total }));
  const domains = (summary.data?.by_domain ?? []).map((item) => ({ label: t(`audit.domain.${item.domain}` as MessageKey) === `audit.domain.${item.domain}` ? item.domain : t(`audit.domain.${item.domain}` as MessageKey), value: item.total }));

  return (
    <>
      <PageHeader
        eyebrow={t("nav.administration")}
        title={t("admin.audit.title")}
        action={<Button type="button" variant="outline" onClick={() => void exportCsv()} disabled={exporting || dateRangeInvalid} className="h-11 gap-2 rounded-lg px-4">{exporting ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" aria-hidden />}{t("audit.export")}</Button>}
      />
      <ErrorBanner message={error || exportError} onRetry={error ? () => void reload() : undefined} />

      <div className="mb-6 grid items-stretch gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel>
          <div className="p-5">
            <div className="mb-4 flex items-baseline justify-between gap-3"><h2 className="text-base font-semibold text-gray-900">{t("audit.chart.volume")}</h2><span className="text-sm text-muted-foreground">{t("audit.kpi.total")} : <strong className="tabular-nums text-gray-900">{summary.data?.total ?? 0}</strong></span></div>
            <AreaChart points={volume} ariaLabel={t("audit.chart.volume.aria")} height={200} />
          </div>
        </Panel>
        <Panel>
          <div className="p-5">
            <h2 className="mb-4 text-base font-semibold text-gray-900">{t("audit.chart.domains")}</h2>
            {domains.length ? <RankedBars items={domains} ariaLabel={t("audit.chart.domains")} /> : <p className="py-8 text-center text-sm text-muted-foreground">{t("admin.audit.empty")}</p>}
          </div>
        </Panel>
      </div>

      <Panel>
        <div className="grid gap-3 border-b border-gray-200 px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-[200px_1fr_160px_160px_auto]">
          <select aria-label={t("audit.filter.domain")} value={domain} onChange={(event) => change(() => setDomain(event.target.value))} className={inputClass}>
            <option value="">{t("audit.filter.domain")} : {t("common.all")}</option>
            {auditDomains.map((item) => <option key={item} value={item}>{t(`audit.domain.${item}` as MessageKey)}</option>)}
          </select>
          <input aria-label={t("audit.filter.actor")} placeholder={t("audit.filter.actor")} value={actor} maxLength={100} onChange={(event) => change(() => setActor(event.target.value))} className={inputClass} />
          <input aria-label={t("audit.filter.from")} type="date" value={from} max={to || undefined} onChange={(event) => change(() => setFrom(event.target.value))} className={inputClass} />
          <input aria-label={t("audit.filter.to")} type="date" value={to} min={from || undefined} onChange={(event) => change(() => setTo(event.target.value))} className={inputClass} />
          <Button type="button" variant="outline" disabled={!hasFilters} onClick={() => change(() => { setDomain(""); setActor(""); setFrom(""); setTo(""); })} className="h-11 gap-2 rounded-lg"><RotateCcw className="size-4" aria-hidden />{t("audit.filter.reset")}</Button>
        </div>
        {loading && !data ? <LoadingBlock /> : null}
        {!loading && !error && entries.length === 0 ? <EmptyBlock message={t("admin.audit.empty")} /> : null}
        {entries.length > 0 ? (
          <div className="overflow-x-auto" role="region" tabIndex={0} aria-label={t("admin.audit.title")}>
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-600">
                <tr>
                  <th scope="col" className="px-4 py-3">{t("ex.table.number")}</th>
                  <th scope="col" className="px-3 py-3">{t("admin.audit.date")}</th>
                  <th scope="col" className="px-3 py-3">{t("admin.audit.action")}</th>
                  <th scope="col" className="px-3 py-3">{t("admin.audit.actor")}</th>
                  <th scope="col" className="px-3 py-3">{t("audit.col.target")}</th>
                  <th scope="col" className="px-3 py-3"><span className="sr-only">{t("audit.detail")}</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {entries.map((entry, index) => (
                  <tr key={entry.key} className="align-top hover:bg-gray-50">
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">{firstNumber + index + 1}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-gray-600">{formatDate(entry.created_at, { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className="px-3 py-3"><span className="font-semibold text-gray-900">{describeAuditAction(t, entry.action)}</span><span className="block font-mono text-xs text-muted-foreground">{entry.action}</span></td>
                    <td className="px-3 py-3 text-gray-800">{entry.actor?.name ?? "-"}<span className="block text-xs text-muted-foreground">{entry.actor?.email}</span></td>
                    <td className="px-3 py-3 text-xs text-gray-600">{entry.target_type}<span className="block font-mono">{entry.target_key}</span></td>
                    <td className="px-3 py-3 text-right"><Button type="button" variant="outline" size="sm" onClick={() => setDetail(entry)}>{t("audit.detail")}</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <Pagination page={meta?.current_page ?? page} lastPage={meta?.last_page ?? 1} onChange={setPage} total={meta?.total} pageSize={meta?.per_page ?? pageSize} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </Panel>

      <dialog ref={dialogRef} aria-labelledby="audit-detail-title" onCancel={(event) => { event.preventDefault(); setDetail(null); }} onClose={() => setDetail(null)} className="m-auto w-[min(94vw,760px)] rounded-2xl border-0 p-0 shadow-2xl backdrop:bg-gray-900/50">
        {detail ? (
          <div className="space-y-4 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="audit-detail-title" className="text-xl font-bold text-gray-900">{describeAuditAction(t, detail.action)}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{formatDate(detail.created_at, { dateStyle: "long", timeStyle: "short" })} · {detail.actor?.name ?? "-"} · {detail.target_type} <span className="font-mono">{detail.target_key}</span></p>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label={t("audit.detail.close")} className="grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-gray-100"><X className="size-5" aria-hidden /></button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <JsonBlock title={t("audit.detail.before")} value={detail.before_state} />
              <JsonBlock title={t("audit.detail.after")} value={detail.after_state} />
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
