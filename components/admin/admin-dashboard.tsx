"use client";

import { Banknote, FileText, UserCheck, UsersRound } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { ErrorBanner, PageHeader, Panel, StatCard } from "@/components/shared/ui-kit";
import { useApiResource } from "@/hooks/use-api-resource";
import type { MessageKey } from "@/lib/i18n/messages";

type AdminStats = {
  period_days: number;
  users: { total: number; active: number; by_role: Record<string, number> };
  applications: { total: number; by_status: Record<string, number>; timeseries: Array<{ date: string; total: number }> };
  revenue: { paid_count: number; by_currency: Record<string, number> };
};

function BreakdownList({ entries, label }: { entries: Array<[string, number]>; label: (key: string) => string }) {
  const max = Math.max(1, ...entries.map(([, value]) => value));
  return (
    <ul className="space-y-3">
      {entries.map(([key, value]) => (
        <li key={key}>
          <div className="mb-1 flex justify-between text-xs"><span className="font-medium text-gray-600">{label(key)}</span><span className="font-semibold text-gray-900">{value}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-(--theme-primary)" style={{ width: `${(value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

function TimeSeries({ points }: { points: Array<{ date: string; total: number }> }) {
  const { formatDate, t } = useI18n();
  const max = Math.max(1, ...points.map((point) => point.total));
  const total = points.reduce((sum, point) => sum + point.total, 0);
  const activeDays = points.filter((point) => point.total > 0).length;
  const first = points[0];
  const last = points[points.length - 1];
  return (
    <div>
      <p className="mb-4 text-sm text-gray-700">{total === 0 ? t("admin.stats.noSubmissions") : t("admin.stats.summary", { total, days: activeDays, max })}</p>
      <div aria-hidden="true" className="flex h-40 items-end gap-1">
      {points.map((point) => (
        <div key={point.date} title={`${formatDate(point.date)} : ${point.total}`} className="flex h-full min-w-0 flex-1 items-end">
          <div className="w-full rounded-t bg-(--theme-primary)/80 transition hover:bg-(--theme-primary)" style={{ height: `${Math.max(point.total > 0 ? 6 : 2, (point.total / max) * 100)}%`, opacity: point.total === 0 ? 0.25 : 1 }} />
        </div>
      ))}
    </div>
    {first && last ? <div aria-hidden="true" className="mt-2 flex justify-between text-sm text-muted-foreground"><span>{formatDate(first.date)}</span><span>{formatDate(last.date)}</span></div> : null}
    <details className="mt-4 text-sm"><summary className="cursor-pointer text-theme-link">{t("admin.stats.values")}</summary><div className="mt-3 max-h-56 overflow-auto"><table className="w-full text-left"><caption className="sr-only">{t("admin.stats.timeseries")}</caption><thead><tr><th scope="col">{t("ex.table.submittedAt")}</th><th scope="col">{t("admin.stats.applications")}</th></tr></thead><tbody>{points.map(point=><tr key={point.date}><td>{formatDate(point.date)}</td><td>{point.total}</td></tr>)}</tbody></table></div></details></div>
  );
}

export function AdminDashboard() {
  const { t } = useI18n();
  const { data, loading, error, reload } = useApiResource<AdminStats>("/admin/stats/dashboard?days=30");
  const revenue = Object.entries(data?.revenue.by_currency ?? {})
    .map(([currency, minor]) => new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(minor / 100))
    .join(" · ");

  return (
    <>
      <PageHeader eyebrow={t("nav.administration")} title={t("admin.title")} description={t("admin.intro")} />
      <ErrorBanner message={error} onRetry={() => void reload()} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("admin.stats.users")} value={data?.users.total ?? 0} icon={<UsersRound />} loading={loading} />
        <StatCard label={t("admin.stats.active")} value={data?.users.active ?? 0} icon={<UserCheck />} tone="blue" loading={loading} />
        <StatCard label={t("admin.stats.applications")} value={data?.applications.total ?? 0} icon={<FileText />} tone="orange" loading={loading} />
        <StatCard label={t("admin.stats.revenue")} value={revenue || "—"} icon={<Banknote />} loading={loading} />
      </section>

      <div className="mt-7 grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel>
          <div className="p-5">
            <div className="mb-4 flex items-baseline justify-between"><h2 className="text-base font-semibold text-gray-900">{t("admin.stats.timeseries")}</h2><span className="text-xs text-muted-foreground">{t("admin.stats.period", { days: data?.period_days ?? 30 })}</span></div>
            <TimeSeries points={data?.applications.timeseries ?? []} />
          </div>
        </Panel>
        <Panel>
          <div className="space-y-6 p-5">
            <div><h2 className="mb-3 text-base font-semibold text-gray-900">{t("admin.stats.byStatus")}</h2><BreakdownList entries={Object.entries(data?.applications.by_status ?? {})} label={(key) => t(`status.${key}` as MessageKey)} /></div>
            <div><h2 className="mb-3 text-base font-semibold text-gray-900">{t("admin.stats.byRole")}</h2><BreakdownList entries={Object.entries(data?.users.by_role ?? {})} label={(key) => t(`role.${key}` as MessageKey)} /></div>
          </div>
        </Panel>
      </div>
    </>
  );
}
