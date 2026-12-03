"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight, Search } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { EmptyBlock, ErrorBanner, LoadingBlock, PageHeader, Pagination, Panel, StatusBadge, inputClass } from "@/components/shared/ui-kit";
import { useApiResource } from "@/hooks/use-api-resource";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useServiceLabels } from "@/hooks/use-service-labels";
import type { MessageKey } from "@/lib/i18n/messages";
import type { StaffApplication, StaffStats } from "@/lib/types";

type QueueKey = "todo" | "waiting" | "done";

/** Files de travail : ce qui attend une action du rôle, ce qui attend quelqu'un d'autre, ce qui est terminé. */
const queuesByRole: Record<string, Record<QueueKey, string[]>> = {
  agent: { todo: ["submitted", "in_review"], waiting: ["returned", "approved", "accepted"], done: ["validated", "rejected"] },
  supervisor: { todo: ["approved", "accepted"], waiting: ["submitted", "in_review", "returned"], done: ["validated", "rejected"] },
};
const queueOrder: QueueKey[] = ["todo", "waiting", "done"];
const allStatuses = ["submitted", "in_review", "approved", "accepted", "validated", "returned", "rejected"];

export function ApplicationQueue() {
  const { t, formatDate } = useI18n();
  const serviceLabel = useServiceLabels();
  const { user } = useAuth();
  const queues = queuesByRole[user?.role ?? ""] ?? null;
  const stats = useApiResource<StaffStats>("/staff/stats/dashboard");
  const [queue, setQueue] = useState<QueueKey | "">(queues ? "todo" : "");
  const [status, setStatus] = useState<string>("");
  const queueStatuses = queues && queue ? queues[queue] : allStatuses;
  const [speed, setSpeed] = useState<string>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  const query = new URLSearchParams({ page: String(page) });
  query.set("status", status || queueStatuses.join(","));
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

      {queues ? (
        <div role="tablist" aria-label={t("staff.queues.label")} className="mb-4 flex flex-wrap gap-2">
          {queueOrder.map((key) => {
            const count = queues[key].reduce((sum, item) => sum + (stats.data?.by_status?.[item] ?? 0), 0);
            const active = queue === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { setQueue(key); setStatus(""); setPage(1); }}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? "border-transparent bg-(--theme-primary) text-white" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"}`}
              >
                {t(`staff.queues.${key}` as MessageKey)}
                <span className={`min-w-6 rounded-full px-1.5 text-center text-xs font-bold tabular-nums ${active ? "bg-white/25 text-white" : "bg-gray-100 text-gray-700"}`}>{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <Panel>
        <div className="grid gap-3 border-b border-gray-200 px-4 py-4 sm:grid-cols-[1fr_auto_auto] sm:px-5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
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
            {queueStatuses.map((item) => <option key={item} value={item}>{t(`status.${item}` as MessageKey)}</option>)}
          </select>
          <select aria-label={t("staff.queue.speed")} value={speed} onChange={(event) => changeFilter(() => setSpeed(event.target.value))} className={`${inputClass} sm:w-40`}>
            <option value="">{t("common.all")}</option>
            <option value="normal">{t("staff.queue.speed.normal")}</option>
            <option value="premium">{t("staff.queue.speed.premium")}</option>
          </select>
        </div>

        {loading && applications.length === 0 ? <LoadingBlock /> : null}
        {!loading && !error && applications.length === 0 ? <EmptyBlock message={t(queue === "todo" && !status && !debouncedSearch && !speed ? "staff.queues.todo.empty" : "staff.queue.empty")} /> : null}

        <ul className="divide-y divide-gray-200">
          {applications.map((application) => (
            <li key={application.key} className="flex flex-col gap-3 px-4 py-4 transition hover:bg-gray-50 sm:flex-row sm:items-center sm:px-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-semibold text-gray-900">{serviceLabel(application.service_configuration_key)}</h2>
                  <StatusBadge status={application.status} />
                  {application.speed_type === "premium" ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold uppercase text-amber-800">{t("staff.queue.speed.premium")}</span> : null}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {t("common.reference")} {application.key.slice(0, 8).toUpperCase()} · {t("staff.queue.submitted", { date: formatDate(application.submitted_at) })}
                </p>
              </div>
              <Link href={`/staff/applications/${application.key}`} className="inline-flex h-9 items-center gap-1.5 self-start rounded-xl bg-(--theme-primary) px-3.5 text-xs font-semibold text-white transition hover:bg-green-900 sm:self-center">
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
