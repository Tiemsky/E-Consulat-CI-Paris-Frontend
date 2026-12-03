"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { EmptyBlock, ErrorBanner, LoadingBlock, PageHeader, Pagination, Panel, StatusBadge, inputClass } from "@/components/shared/ui-kit";
import { useApiResource } from "@/hooks/use-api-resource";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useServiceLabels } from "@/hooks/use-service-labels";
import type { MessageKey } from "@/lib/i18n/messages";
import type { StaffApplication } from "@/lib/types";

const statuses = ["submitted", "in_review", "approved", "accepted", "validated", "returned", "rejected"] as const;

export function ApplicationQueue() {
  const { t, formatDate } = useI18n();
  const serviceLabel = useServiceLabels();
  const [status, setStatus] = useState<string>("");
  const [speed, setSpeed] = useState<string>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  const query = new URLSearchParams({ page: String(page) });
  if (status) query.set("status", status);
  if (speed) query.set("speed_type", speed);
  if (debouncedSearch) query.set("search", debouncedSearch);

  const { data, meta, loading, error, reload } = useApiResource<StaffApplication[]>(`/staff/applications?${query}`);
  const applications = data ?? [];

  function changeFilter(update: () => void) {
    update();
    setPage(1);
  }

  return (
    <>
      <PageHeader eyebrow={t("staff.title")} title={t("staff.queue.title")} />
      <ErrorBanner message={error} onRetry={() => void reload()} />

      <Panel>
        <div className="grid gap-3 border-b border-[#edf0e9] px-4 py-4 sm:grid-cols-[1fr_auto_auto] sm:px-5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8d988e]" aria-hidden />
            <input
              aria-label={t("staff.queue.search")}
              type="search"
              value={search}
              onChange={(event) => changeFilter(() => setSearch(event.target.value))}
              placeholder={t("staff.queue.search")}
              className={`${inputClass} pl-10`}
            />
          </div>
          <select aria-label={t("admin.users.status")} value={status} onChange={(event) => changeFilter(() => setStatus(event.target.value))} className={`${inputClass} sm:w-48`}>
            <option value="">{t("common.all")}</option>
            {statuses.map((item) => <option key={item} value={item}>{t(`status.${item}` as MessageKey)}</option>)}
          </select>
          <select aria-label={t("staff.queue.speed")} value={speed} onChange={(event) => changeFilter(() => setSpeed(event.target.value))} className={`${inputClass} sm:w-40`}>
            <option value="">{t("common.all")}</option>
            <option value="normal">{t("staff.queue.speed.normal")}</option>
            <option value="premium">{t("staff.queue.speed.premium")}</option>
          </select>
        </div>

        {loading && applications.length === 0 ? <LoadingBlock /> : null}
        {!loading && !error && applications.length === 0 ? <EmptyBlock message={t("staff.queue.empty")} /> : null}

        <ul className="divide-y divide-[#edf0e9]">
          {applications.map((application) => (
            <li key={application.key} className="flex flex-col gap-3 px-4 py-4 transition hover:bg-[#fbfcf9] sm:flex-row sm:items-center sm:px-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-semibold text-[#2b4032]">{serviceLabel(application.service_configuration_key)}</h2>
                  <StatusBadge status={application.status} />
                  {application.speed_type === "premium" ? <span className="rounded-full bg-[#fff3e3] px-2 py-0.5 text-[10px] font-bold uppercase text-[#b87825]">{t("staff.queue.speed.premium")}</span> : null}
                </div>
                <p className="mt-1.5 text-xs text-[#879187]">
                  {t("common.reference")} {application.key.slice(0, 8).toUpperCase()} · {t("staff.queue.submitted", { date: formatDate(application.submitted_at) })}
                </p>
              </div>
              <Link href={`/staff/applications/${application.key}`} className="inline-flex h-9 items-center gap-1.5 self-start rounded-xl bg-[#087a43] px-3.5 text-xs font-semibold text-white transition hover:bg-[#06683a] sm:self-center">
                {t("staff.queue.open")}<ArrowRight className="size-3.5" />
              </Link>
            </li>
          ))}
        </ul>
        <Pagination page={meta?.current_page ?? page} lastPage={meta?.last_page ?? 1} onChange={setPage} />
      </Panel>
    </>
  );
}
