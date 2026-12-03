"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, ClipboardList, FileSignature, Hourglass, Layers } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { EmptyBlock, ErrorBanner, LoadingBlock, PageHeader, Panel, StatCard, StatusBadge } from "@/components/shared/ui-kit";
import { useApiResource } from "@/hooks/use-api-resource";
import { useServiceLabels } from "@/hooks/use-service-labels";
import type { StaffApplication, StaffStats } from "@/lib/types";

export function StaffDashboard() {
  const { user } = useAuth();
  const { t, formatDate } = useI18n();
  const serviceLabel = useServiceLabels();
  const stats = useApiResource<StaffStats>("/staff/stats/dashboard");
  const recent = useApiResource<StaffApplication[]>("/staff/applications?status=submitted&per_page=5");

  const data = stats.data;
  const isSupervisor = user?.role === "supervisor";

  return (
    <>
      <PageHeader
        eyebrow={t("staff.title")}
        title={t("staff.hello", { name: user?.name.split(" ")[0] ?? "" })}
        description={t("staff.intro")}
      />
      <ErrorBanner message={stats.error} onRetry={() => void stats.reload()} />

      <section aria-label={t("staff.title")} className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
        <StatCard label={t("staff.stats.total")} value={data?.total ?? 0} icon={<Layers />} loading={stats.loading} />
        <StatCard label={t("staff.stats.review")} value={data?.awaiting_review ?? 0} icon={<ClipboardList />} loading={stats.loading} />
        {isSupervisor ? <StatCard label={t("staff.stats.signature")} value={data?.awaiting_signature ?? 0} icon={<FileSignature />} loading={stats.loading} /> : null}
        <StatCard label={t("staff.stats.premium")} value={data?.premium_pending ?? 0} icon={<Hourglass />} tone="orange" loading={stats.loading} />
        <StatCard label={t("staff.stats.appointments")} value={data?.appointments_today ?? 0} icon={<CalendarDays />} loading={stats.loading} />
      </section>

      <Panel className="mt-7">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="text-base font-semibold text-gray-900">{t("staff.queue.title")}</h2>
          <Link href="/staff/applications" className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-800 hover:text-green-900">
            {t("nav.queue")}<ArrowRight className="size-4" />
          </Link>
        </div>
        {recent.loading ? <LoadingBlock /> : null}
        {!recent.loading && (recent.data ?? []).length === 0 ? <EmptyBlock message={t("staff.queues.todo.empty")} /> : null}
        <ul className="divide-y divide-gray-200">
          {(recent.data ?? []).map((application) => (
            <li key={application.key}>
              <Link href={`/staff/applications/${application.key}`} className="flex items-center gap-3 px-5 py-4 transition hover:bg-gray-50">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900">{application.applicant?.full_name || serviceLabel(application.service_configuration_key)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {application.applicant?.full_name ? `${serviceLabel(application.service_configuration_key)} · ` : ""}{t("common.reference")} {application.key.slice(0, 8).toUpperCase()} · {t("staff.queue.submitted", { date: formatDate(application.submitted_at) })}
                  </p>
                </div>
                <StatusBadge status={application.status} />
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
