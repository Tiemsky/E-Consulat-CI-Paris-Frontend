"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { EmptyBlock, ErrorBanner, Field, LoadingBlock, PageHeader, Pagination, Panel, SuccessBanner, inputClass } from "@/components/shared/ui-kit";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { AuthApiError } from "@/lib/auth-api";
import type { AppointmentSlot } from "@/lib/types";

const weekdays = [
  { value: 1, label: "Lun / Mon" },
  { value: 2, label: "Mar / Tue" },
  { value: 3, label: "Mer / Wed" },
  { value: 4, label: "Jeu / Thu" },
  { value: 5, label: "Ven / Fri" },
  { value: 6, label: "Sam / Sat" },
  { value: 7, label: "Dim / Sun" },
];

function today(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
}

export function SlotManager() {
  const { user, authenticatedRequest } = useAuth();
  const { t, formatDate } = useI18n();
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState(today);
  const isSupervisor = user?.role === "supervisor";
  const { data, meta, loading, error, reload } = useApiResource<AppointmentSlot[]>(`/staff/appointment-slots?date_from=${from}&page=${page}`);
  const [pending, setPending] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const [single, setSingle] = useState({ slot_date: today(), start_time: "09:00", capacity: 1 });
  const [bulk, setBulk] = useState({ start_date: today(), end_date: today(), days_of_week: [1, 2, 3, 4, 5], start_time: "09:00", end_time: "12:00", interval: 30, capacity: 1 });

  async function mutate(label: string, task: () => Promise<unknown>) {
    setPending(label);
    setFormError("");
    setMessage("");
    try {
      await task();
      setMessage(t("common.save"));
      await reload();
    } catch (caught) {
      setFormError(caught instanceof AuthApiError || caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(null);
    }
  }

  function createSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void mutate("single", () => authenticatedRequest("/staff/appointment-slots", { method: "POST", body: single }));
  }

  function generateSlots(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void mutate("bulk", () => authenticatedRequest("/staff/appointment-slots/bulk", { method: "POST", body: bulk }));
  }

  function toggleDay(day: number) {
    setBulk((current) => ({
      ...current,
      days_of_week: current.days_of_week.includes(day) ? current.days_of_week.filter((item) => item !== day) : [...current.days_of_week, day].sort(),
    }));
  }

  const slots = data ?? [];

  return (
    <>
      <PageHeader eyebrow={t("staff.title")} title={t("staff.slots.title")} description={isSupervisor ? undefined : t("staff.slots.supervisor-only")} />
      <ErrorBanner message={error || formError} onRetry={error ? () => void reload() : undefined} />
      <SuccessBanner message={message} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel>
          <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-4">
            <label htmlFor="slots-from" className="text-xs font-semibold text-gray-700">{t("staff.slots.bulk.from")}</label>
            <input id="slots-from" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} className={`${inputClass} w-44`} />
          </div>
          {loading && !data ? <LoadingBlock /> : null}
          {!loading && slots.length === 0 ? <EmptyBlock message={t("staff.slots.empty")} /> : null}
          <ul className="divide-y divide-gray-200">
            {slots.map((slot) => (
              <li key={slot.key} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <span className="min-w-0 flex-1 text-sm font-semibold text-gray-900">
                  {formatDate(slot.slot_date, { weekday: "short", day: "numeric", month: "short" })} · {slot.start_time}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">{t("staff.slots.booked", { booked: slot.booked_count, capacity: slot.capacity })}</span>
                </span>
                {isSupervisor ? (
                  <>
                    <Button type="button" variant="outline" size="sm" disabled={pending !== null} onClick={() => void mutate(slot.key, () => authenticatedRequest(`/staff/appointment-slots/${slot.key}`, { method: "PATCH", body: { is_active: !slot.is_active } }))}>
                      {slot.is_active ? t("staff.slots.toggle.on") : t("staff.slots.toggle.off")}
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={t("staff.slots.delete")} disabled={pending !== null || slot.booked_count > 0} onClick={() => void mutate(slot.key, () => authenticatedRequest(`/staff/appointment-slots/${slot.key}`, { method: "DELETE" }))}>
                      {pending === slot.key ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                    </Button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
          <Pagination page={meta?.current_page ?? page} lastPage={meta?.last_page ?? 1} onChange={setPage} />
        </Panel>

        {isSupervisor ? (
          <div className="space-y-6">
            <Panel>
              <form onSubmit={createSlot} className="space-y-3 p-5">
                <h2 className="text-base font-semibold text-gray-900">{t("staff.slots.create")}</h2>
                <Field label={t("staff.slots.date")} htmlFor="slot-date"><input id="slot-date" type="date" required value={single.slot_date} onChange={(event) => setSingle({ ...single, slot_date: event.target.value })} className={inputClass} /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("staff.slots.time")} htmlFor="slot-time"><input id="slot-time" type="time" required value={single.start_time} onChange={(event) => setSingle({ ...single, start_time: event.target.value })} className={inputClass} /></Field>
                  <Field label={t("staff.slots.capacity")} htmlFor="slot-capacity"><input id="slot-capacity" type="number" min={1} max={100} required value={single.capacity} onChange={(event) => setSingle({ ...single, capacity: Number(event.target.value) })} className={inputClass} /></Field>
                </div>
                <Button type="submit" disabled={pending !== null} className="h-10 w-full rounded-xl">{pending === "single" ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("staff.slots.create")}</Button>
              </form>
            </Panel>

            <Panel>
              <form onSubmit={generateSlots} className="space-y-3 p-5">
                <h2 className="text-base font-semibold text-gray-900">{t("staff.slots.bulk")}</h2>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("staff.slots.bulk.from")} htmlFor="bulk-from"><input id="bulk-from" type="date" required value={bulk.start_date} onChange={(event) => setBulk({ ...bulk, start_date: event.target.value })} className={inputClass} /></Field>
                  <Field label={t("staff.slots.bulk.to")} htmlFor="bulk-to"><input id="bulk-to" type="date" required value={bulk.end_date} onChange={(event) => setBulk({ ...bulk, end_date: event.target.value })} className={inputClass} /></Field>
                </div>
                <fieldset>
                  <legend className="mb-1.5 text-xs font-semibold text-gray-700">{t("staff.slots.bulk.days")}</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {weekdays.map((day) => (
                      <button key={day.value} type="button" aria-pressed={bulk.days_of_week.includes(day.value)} onClick={() => toggleDay(day.value)} className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${bulk.days_of_week.includes(day.value) ? "border-(--theme-primary) bg-green-50 text-green-800" : "border-gray-200 text-muted-foreground"}`}>
                        {day.label.split(" / ")[0]}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("staff.slots.bulk.start")} htmlFor="bulk-start"><input id="bulk-start" type="time" required value={bulk.start_time} onChange={(event) => setBulk({ ...bulk, start_time: event.target.value })} className={inputClass} /></Field>
                  <Field label={t("staff.slots.bulk.end")} htmlFor="bulk-end"><input id="bulk-end" type="time" required value={bulk.end_time} onChange={(event) => setBulk({ ...bulk, end_time: event.target.value })} className={inputClass} /></Field>
                  <Field label={t("staff.slots.bulk.interval")} htmlFor="bulk-interval"><input id="bulk-interval" type="number" min={15} max={240} step={5} required value={bulk.interval} onChange={(event) => setBulk({ ...bulk, interval: Number(event.target.value) })} className={inputClass} /></Field>
                  <Field label={t("staff.slots.capacity")} htmlFor="bulk-capacity"><input id="bulk-capacity" type="number" min={1} max={100} required value={bulk.capacity} onChange={(event) => setBulk({ ...bulk, capacity: Number(event.target.value) })} className={inputClass} /></Field>
                </div>
                <Button type="submit" disabled={pending !== null || bulk.days_of_week.length === 0} className="h-10 w-full rounded-xl">{pending === "bulk" ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("staff.slots.bulk")}</Button>
              </form>
            </Panel>
          </div>
        ) : null}
      </div>
    </>
  );
}
