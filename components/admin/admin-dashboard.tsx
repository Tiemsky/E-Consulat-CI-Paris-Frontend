"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Banknote, CalendarClock, Clock3, FileText, Inbox, Minus, RefreshCw, UsersRound } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { AreaChart, BarChart, DonutChart, RankedBars } from "@/components/shared/charts";
import { ErrorBanner, PageHeader, Panel } from "@/components/shared/ui-kit";
import { useApiResource } from "@/hooks/use-api-resource";
import { describeAuditAction } from "@/lib/audit";
import type { AuditEntry } from "@/lib/audit";
import type { MessageKey } from "@/lib/i18n/messages";

type AdminStats = {
  period_days: number;
  period: { submitted: number; submitted_previous: number; new_accounts: number; pending_invitations: number };
  workload: { awaiting_agent: number; awaiting_supervisor: number; returned: number; aged: number; aged_after_days: number };
  processing: { decided: number; average_hours: number | null };
  by_service: Array<{ service: string; service_en?: string; total: number }>;
  by_speed: { normal: number; premium: number };
  revenue_timeseries: Array<{ date: string; total: number }>;
  appointments: { today: number; next_7_days: number };
  users: { total: number; active: number; by_role: Record<string, number> };
  applications: { total: number; by_status: Record<string, number>; timeseries: Array<{ date: string; total: number }> };
  revenue: { paid_count: number; by_currency: Record<string, number> };
};

const periods = [7, 30, 90] as const;
const statusColors: Record<string, string> = {
  draft: "#c5d1c8", awaiting_payment: "#e7a76d", submitted: "#5b8def", in_review: "#8b5cf6",
  returned: "#f59e0b", approved: "#14b8a6", accepted: "#22a06b", validated: "#145c40", rejected: "#d1495b",
};

function Trend({ current, previous }: { current: number; previous: number }) {
  const { t } = useI18n();
  if (previous === 0) {
    return <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground"><Minus className="size-3.5" aria-hidden />{current === 0 ? t("admin.dash.trend.flat") : t("admin.dash.trend.new")}</span>;
  }
  const delta = Math.round(((current - previous) / previous) * 100);
  if (delta === 0) return <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground"><Minus className="size-3.5" aria-hidden />{t("admin.dash.trend.flat")}</span>;
  const up = delta > 0;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${up ? "text-emerald-700" : "text-red-700"}`}>
      {up ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
      {t(up ? "admin.dash.trend.up" : "admin.dash.trend.down", { value: Math.abs(delta) })}
    </span>
  );
}

function Kpi({ label, value, icon, footer, tone = "default", loading }: { label: string; value: string; icon: React.ReactNode; footer: React.ReactNode; tone?: "default" | "warning"; loading: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-gray-600">{label}</p>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone === "warning" ? "bg-amber-50 text-amber-700" : "bg-theme-tint text-theme-icon"}`}>{icon}</span>
      </div>
      <p className="mt-3 text-3xl font-bold leading-none tabular-nums text-gray-900">{loading ? "-" : value}</p>
      <div className="mt-3 min-h-5 text-sm text-muted-foreground">{loading ? null : footer}</div>
    </div>
  );
}

export function AdminDashboard() {
  const { t, formatDate, locale } = useI18n();
  const [days, setDays] = useState<(typeof periods)[number]>(30);
  const { data, loading, error, reload } = useApiResource<AdminStats>(`/admin/stats/dashboard?days=${days}`);
  const activity = useApiResource<AuditEntry[]>("/admin/audit-logs?per_page=10");

  const currency = new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const revenueSeries = (data?.revenue_timeseries ?? []).map((point) => ({ label: formatDate(point.date, { day: "numeric", month: "short" }), value: point.total / 100 }));
  const revenueTotal = revenueSeries.reduce((sum, point) => sum + point.value, 0);
  const submissionSeries = (data?.applications.timeseries ?? []).map((point) => ({ label: formatDate(point.date, { day: "numeric", month: "short" }), value: point.total }));
  const workload = data?.workload;
  const backlog = (workload?.awaiting_agent ?? 0) + (workload?.awaiting_supervisor ?? 0);
  const hours = data?.processing.average_hours ?? null;
  const delay = hours === null ? "-" : hours >= 48 ? t("admin.dash.days", { value: (hours / 24).toFixed(1).replace(".", locale === "en" ? "." : ",") }) : t("admin.dash.hours", { value: hours.toFixed(1).replace(".", locale === "en" ? "." : ",") });
  const statusSlices = Object.entries(data?.applications.by_status ?? {})
    .filter(([, value]) => value > 0)
    .map(([status, value]) => ({ label: t(`status.${status}` as MessageKey), value, color: statusColors[status] ?? "#9ca3af" }));
  const services = (data?.by_service ?? []).map((item) => ({ label: locale === "en" ? (item.service_en || item.service) : item.service, value: item.total }));

  return (
    <>
      <PageHeader
        eyebrow={t("nav.administration")}
        title={t("admin.title")}
        description={t("admin.intro")}
        action={(
          <div className="flex items-center gap-2">
            <div role="group" aria-label={t("admin.dash.period.label")} className="inline-flex rounded-lg border border-gray-200 bg-white p-1">
              {periods.map((value) => (
                <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)} className={`min-h-9 rounded-md px-3 text-sm font-semibold transition ${days === value ? "bg-(--theme-primary) text-white" : "text-gray-700 hover:bg-gray-50"}`}>{t(`admin.dash.period.${value}` as MessageKey)}</button>
              ))}
            </div>
            <button type="button" onClick={() => { void reload(); void activity.reload(); }} aria-label={t("admin.dash.refresh")} title={t("admin.dash.refresh")} className="grid size-11 place-items-center rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden /></button>
          </div>
        )}
      />
      <ErrorBanner message={error} onRetry={() => void reload()} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label={t("admin.title")}>
        <Kpi loading={loading} label={t("admin.dash.kpi.submitted")} value={String(data?.period.submitted ?? 0)} icon={<FileText className="size-5" />} footer={<Trend current={data?.period.submitted ?? 0} previous={data?.period.submitted_previous ?? 0} />} />
        <Kpi loading={loading} label={t("admin.dash.kpi.revenue")} value={currency.format(revenueTotal)} icon={<Banknote className="size-5" />} footer={t("admin.dash.kpi.revenue.hint", { count: data?.revenue.paid_count ?? 0 })} />
        <Kpi
          loading={loading}
          tone={(workload?.aged ?? 0) > 0 ? "warning" : "default"}
          label={t("admin.dash.kpi.backlog")}
          value={String(backlog)}
          icon={<Inbox className="size-5" />}
          footer={(workload?.aged ?? 0) > 0 ? <span className="font-medium text-amber-800">{t("admin.dash.kpi.backlog.aged", { count: workload?.aged ?? 0, days: workload?.aged_after_days ?? 7 })}</span> : t("admin.dash.kpi.backlog.ok")}
        />
        <Kpi loading={loading} label={t("admin.dash.kpi.delay")} value={delay} icon={<Clock3 className="size-5" />} footer={data?.processing.decided ? t("admin.dash.kpi.delay.hint", { count: data.processing.decided }) : t("admin.dash.kpi.delay.none")} />
      </section>

      <div className="mt-6 grid items-stretch gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel>
          <div className="p-5">
            <h2 className="mb-4 text-base font-semibold text-gray-900">{t("admin.dash.chart.submissions")}</h2>
            <AreaChart points={submissionSeries} ariaLabel={t("admin.dash.chart.submissions.aria")} height={340} />
          </div>
        </Panel>
        <Panel>
          <div className="p-5">
            <h2 className="mb-4 text-base font-semibold text-gray-900">{t("admin.dash.chart.status")}</h2>
            <DonutChart slices={statusSlices} ariaLabel={t("admin.dash.chart.status.aria")} centerLabel={t("admin.dash.chart.status.center")} />
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel>
          <div className="p-5">
            <h2 className="mb-4 text-base font-semibold text-gray-900">{t("admin.dash.chart.revenue")}</h2>
            <BarChart points={revenueSeries} ariaLabel={t("admin.dash.chart.revenue.aria")} formatValue={(value) => currency.format(value)} />
          </div>
        </Panel>
        <Panel>
          <div className="p-5">
            <h2 className="mb-4 text-base font-semibold text-gray-900">{t("admin.dash.chart.services")}</h2>
            {services.length ? <RankedBars items={services} ariaLabel={t("admin.dash.chart.services.aria")} /> : <p className="py-8 text-center text-sm text-muted-foreground">{t("admin.dash.chart.services.empty")}</p>}
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-3">
        <Panel>
          <div className="space-y-3 p-5">
            <h2 className="text-base font-semibold text-gray-900">{t("admin.dash.workload")}</h2>
            {([
              ["admin.dash.workload.agent", workload?.awaiting_agent ?? 0],
              ["admin.dash.workload.supervisor", workload?.awaiting_supervisor ?? 0],
              ["admin.dash.workload.returned", workload?.returned ?? 0],
              ["admin.dash.workload.premium", data?.by_speed.premium ?? 0],
            ] as const).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between border-b border-gray-100 pb-2.5 text-sm last:border-0 last:pb-0"><span className="text-gray-700">{t(key)}</span><span className="font-semibold tabular-nums text-gray-900">{value}</span></div>
            ))}
          </div>
        </Panel>
        <Panel>
          <div className="space-y-3 p-5">
            <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-gray-900">{t("admin.dash.accounts")}</h2><UsersRound className="size-5 text-theme-icon" aria-hidden /></div>
            <p className="text-3xl font-bold tabular-nums text-gray-900">{data?.users.total ?? 0}</p>
            <ul className="space-y-1.5 text-sm text-gray-700">
              {Object.entries(data?.users.by_role ?? {}).filter(([, value]) => value > 0).map(([role, value]) => <li key={role} className="flex justify-between"><span>{t(`role.${role}` as MessageKey)}</span><span className="font-semibold tabular-nums">{value}</span></li>)}
            </ul>
            <p className="text-sm text-muted-foreground">{t("admin.dash.accounts.new", { count: data?.period.new_accounts ?? 0 })}<br />{t("admin.dash.accounts.invitations", { count: data?.period.pending_invitations ?? 0 })}</p>
            <Link href="/admin/users" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-theme-link">{t("admin.dash.accounts.manage")}<ArrowRight className="size-4" aria-hidden /></Link>
          </div>
        </Panel>
        <Panel>
          <div className="space-y-3 p-5">
            <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-gray-900">{t("admin.dash.appointments")}</h2><CalendarClock className="size-5 text-theme-icon" aria-hidden /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-gray-50 p-3"><p className="text-2xl font-bold tabular-nums text-gray-900">{data?.appointments.today ?? 0}</p><p className="text-xs text-muted-foreground">{t("admin.dash.appointments.today")}</p></div>
              <div className="rounded-lg bg-gray-50 p-3"><p className="text-2xl font-bold tabular-nums text-gray-900">{data?.appointments.next_7_days ?? 0}</p><p className="text-xs text-muted-foreground">{t("admin.dash.appointments.week")}</p></div>
            </div>
          </div>
        </Panel>
      </div>

      <Panel className="mt-6">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="text-base font-semibold text-gray-900">{t("admin.dash.activity")}</h2>
          <Link href="/admin/audit-logs" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-theme-link">{t("admin.dash.activity.all")}<ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        {(activity.data ?? []).length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("admin.dash.activity.empty")}</p> : (
          <ul className="divide-y divide-gray-100">
            {(activity.data ?? []).slice(0, 6).map((entry) => (
              <li key={entry.key} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <span className="font-semibold text-gray-900">{describeAuditAction(t, entry.action)}</span>
                <span className="text-muted-foreground">{entry.actor?.name ?? "-"}</span>
                <span className="ml-auto text-xs tabular-nums text-muted-foreground">{formatDate(entry.created_at, { dateStyle: "short", timeStyle: "short" })}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
