"use client";

import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { EmptyBlock, ErrorBanner, LoadingBlock, PageHeader, Panel, StatusBadge } from "@/components/shared/ui-kit";
import { useApiResource } from "@/hooks/use-api-resource";
import { useServiceLabels } from "@/hooks/use-service-labels";
import type { StaffApplication } from "@/lib/types";

export function AppointmentsToday() {
  const { t, formatDate } = useI18n();
  const serviceLabel = useServiceLabels();
  const { data, loading, error, reload } = useApiResource<StaffApplication[]>("/staff/appointments/today");
  const appointments = data ?? [];

  return (
    <>
      <PageHeader eyebrow={t("staff.title")} title={t("staff.appointments.title")} />
      <ErrorBanner message={error} onRetry={() => void reload()} />
      <Panel>
        {loading && !data ? <LoadingBlock /> : null}
        {!loading && !error && appointments.length === 0 ? <EmptyBlock message={t("staff.appointments.empty")} /> : null}
        <ul className="divide-y divide-gray-200">
          {appointments.map((application) => (
            <li key={application.key}>
              <Link href={`/staff/applications/${application.key}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-gray-50">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-green-50 text-sm font-bold text-green-800">
                  {application.appointment ? formatDate(application.appointment.appointment_at, { hour: "2-digit", minute: "2-digit" }) : <CalendarDays className="size-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-gray-900">{serviceLabel(application.service_configuration_key)}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {t("common.reference")} {application.key.slice(0, 8).toUpperCase()}
                    {application.appointment?.checked_in_at ? ` · ${t("staff.review.checkin.done", { date: formatDate(application.appointment.checked_in_at, { timeStyle: "short" }) })}` : ""}
                  </span>
                </span>
                <StatusBadge status={application.status} />
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
