"use client";

import { StatusPill } from "@/components/shared/ui-kit";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  CalendarDays,
  CalendarClock,
  FileCheck2,
  LoaderCircle,
  Plus,
  Search,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ExpressShell } from "@/components/express/express-shell";
import { useI18n } from "@/components/i18n/locale-provider";
import { AuthApiError, authRequest, type ApiEnvelope } from "@/lib/auth-api";

type ApplicationStatus =
  | "draft"
  | "awaiting_payment"
  | "submitted"
  | "in_review"
  | "returned"
  | "approved"
  | "rejected"
  | "accepted"
  | "validated";

type CitizenApplication = {
  key: string;
  status: ApplicationStatus;
  service_configuration_key: string;
  submitted_at: string | null;
  created_at?: string;
  updated_at?: string;
  fee?: { currency?: string; amount_minor?: number } | null;
  external_payment?: { url?: string } | null;
  appointment?: { appointment_at: string; checked_in_at?: string | null } | null;
};

type ServiceConfiguration = {
  key: string;
  slug: string;
  service?: { name_fr?: string; name?: string } | null;
  sub_service?: { name_fr?: string; name?: string } | null;
  operation?: { name_fr?: string; name?: string } | null;
  requires_appointment?: boolean;
};

const filters = ["all", "in_progress", "draft", "returned", "completed"] as const;

type FilterKey = (typeof filters)[number];

function responseData<T>(response: ApiEnvelope<T>): T | undefined {
  return response.data;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function serviceNames(application: CitizenApplication, catalog: ServiceConfiguration[]): { service: string; subService: string } {
  const config = catalog.find((item) => item.key === application.service_configuration_key);
  const service = config?.service?.name_fr ?? config?.service?.name ?? "—";
  const subService = config?.operation?.name_fr ?? config?.sub_service?.name_fr ?? config?.operation?.name ?? config?.sub_service?.name ?? "—";
  return { service, subService };
}

function isProcessing(status: ApplicationStatus): boolean {
  return ["awaiting_payment", "submitted", "in_review", "approved", "accepted"].includes(status);
}

function isComplete(status: ApplicationStatus): boolean {
  return ["validated", "rejected", "accepted"].includes(status);
}

function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const { t } = useI18n();
  const label = t(`ex.status.${status}` as never);
  return <StatusPill status={status} label={label === `ex.status.${status}` ? status : label} />;
}

export function CitizenDashboard() {
  const router = useRouter();
  const { t } = useI18n();
  const { user, authenticatedRequest, authenticatedDownload } = useAuth();
  const [applications, setApplications] = useState<CitizenApplication[]>([]);
  const [catalog, setCatalog] = useState<ServiceConfiguration[]>([]);
  const [openedAt] = useState(() => Date.now());
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [downloadingReceiptKey, setDownloadingReceiptKey] = useState<string | null>(null);
  const [appointmentApplicationKey, setAppointmentApplicationKey] = useState<string | null>(null);
  const [availableSlots, setAvailableSlots] = useState<Array<{ key: string; slot_date: string; start_time: string }>>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingSlotKey, setBookingSlotKey] = useState<string | null>(null);
  const [appointmentError, setAppointmentError] = useState("");


  const loadDashboard = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");
    try {
      const [applicationResponse, catalogResponse] = await Promise.all([
        authenticatedRequest<CitizenApplication[]>(`/applications?page=${page}`, { method: "GET" }),
        authRequest<Array<{ configurations?: ServiceConfiguration[] }>>("/services", { method: "GET" }),
      ]);
      const applicationData = responseData<CitizenApplication[]>(applicationResponse);
      const serviceData = responseData<Array<{ configurations?: ServiceConfiguration[] }>>(catalogResponse);
      setApplications(Array.isArray(applicationData) ? applicationData : []);
      setCatalog(Array.isArray(serviceData) ? serviceData.flatMap((service) => service.configurations ?? []) : []);
      setCurrentPage(applicationResponse.meta?.current_page ?? page);
      setLastPage(applicationResponse.meta?.last_page ?? 1);
      setTotalCount(applicationResponse.meta?.total ?? applicationData?.length ?? 0);
    } catch (caught) {
      if (caught instanceof AuthApiError && caught.status === 401) {
        router.replace("/login");
      } else {
        setError(caught instanceof Error ? caught.message : "Le chargement de vos démarches a échoué.");
      }
    } finally {
      setLoading(false);
    }
  }, [authenticatedRequest, router]);

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => void loadDashboard(), 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard, user]);

  const filteredApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("fr-FR");
    return applications.filter((application) => {
      const matchesFilter = filter === "all"
        || (filter === "in_progress" && isProcessing(application.status))
        || (filter === "draft" && application.status === "draft")
        || (filter === "returned" && application.status === "returned")
        || (filter === "completed" && isComplete(application.status));
      const names = serviceNames(application, catalog);
      const matchesQuery = !normalizedQuery
        || names.service.toLocaleLowerCase("fr-FR").includes(normalizedQuery)
        || names.subService.toLocaleLowerCase("fr-FR").includes(normalizedQuery)
        || application.key.toLocaleLowerCase("fr-FR").includes(normalizedQuery);
      return matchesFilter && matchesQuery;
    });
  }, [applications, catalog, filter, query]);

  async function downloadReceipt(application: CitizenApplication) {
    setDownloadingReceiptKey(application.key);
    setError("");
    try {
      const pdf = await authenticatedDownload(`/applications/${application.key}/receipt`);
      const objectUrl = URL.createObjectURL(pdf);
      const downloadLink = document.createElement("a");
      downloadLink.href = objectUrl;
      downloadLink.download = `recepisse-${application.key.slice(0, 8).toLocaleUpperCase("fr-FR")}.pdf`;
      document.body.append(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Le récépissé n’a pas pu être téléchargé.");
    } finally {
      setDownloadingReceiptKey(null);
    }
  }

  async function loadAvailableSlots(application: CitizenApplication) {
    setAppointmentApplicationKey(application.key);
    setAvailableSlots([]);
    setAppointmentError("");
    setLoadingSlots(true);
    try {
      const response = await authenticatedRequest<Array<{ key: string; slot_date: string; start_time: string }>>(
        `/applications/${application.key}/appointment/available-slots`,
        { method: "GET" },
      );
      setAvailableSlots(response.data ?? []);
    } catch (caught) {
      setAppointmentError(caught instanceof Error ? caught.message : "Les créneaux n’ont pas pu être chargés.");
    } finally {
      setLoadingSlots(false);
    }
  }

  async function bookAppointment(applicationKey: string, slotKey: string) {
    setBookingSlotKey(slotKey);
    setAppointmentError("");
    try {
      const response = await authenticatedRequest<CitizenApplication>(
        `/applications/${applicationKey}/appointment`,
        { method: "POST", body: { slot_key: slotKey } },
      );
      if (response.data) {
        setApplications((current) => current.map((application) => application.key === applicationKey ? response.data! : application));
      }
      setAppointmentApplicationKey(null);
      setAvailableSlots([]);
    } catch (caught) {
      setAppointmentError(caught instanceof Error ? caught.message : "La réservation n’a pas abouti. Réessayez.");
    } finally {
      setBookingSlotKey(null);
    }
  }

  const slotsOpen = appointmentApplicationKey !== null;
  const bookable = applications.filter((application) => application.status === "validated" && !application.appointment?.appointment_at && catalog.find((item) => item.key === application.service_configuration_key)?.requires_appointment);
  const booked = applications.filter((application) => application.appointment?.appointment_at);

  const nextAction = (() => {
    const named = (application: CitizenApplication) => {
      const names = serviceNames(application, catalog);
      return names.service === names.subService || names.service === "—" ? names.subService : `${names.service} · ${names.subService}`;
    };
    const open = (application: CitizenApplication) => `/dashboard/applications/${application.key}`;
    const returned = applications.find((application) => application.status === "returned");
    if (returned) return { Icon: FileCheck2, label: t("ex.home.next.returned"), detail: named(returned), href: open(returned), cta: t("ex.application.continue") };
    const awaitingPayment = applications.find((application) => application.status === "awaiting_payment");
    if (awaitingPayment) return { Icon: FileCheck2, label: t("ex.home.next.payment"), detail: named(awaitingPayment), href: open(awaitingPayment), cta: t("ex.application.continue") };
    const toBook = bookable[0];
    if (toBook) return { Icon: CalendarClock, label: t("ex.home.next.appointment"), detail: named(toBook), href: "#appointments", cta: t("ex.appointment.bookNow") };
    const draft = applications.find((application) => application.status === "draft");
    if (draft) return { Icon: FileCheck2, label: t("ex.home.next.draft"), detail: named(draft), href: open(draft), cta: t("ex.application.continue") };
    const upcoming = booked.find((application) => application.appointment?.appointment_at && new Date(application.appointment.appointment_at).getTime() > openedAt);
    if (upcoming) return { Icon: CalendarClock, label: t("ex.home.next.upcoming", { date: formatDate(upcoming.appointment?.appointment_at) }), detail: named(upcoming), href: "#appointments", cta: t("ex.appointment.viewBooking") };
    return null;
  })();

  return (
    <ExpressShell>
      <section className="workspace-welcome" aria-label={t("shell.workspace")}>
        <div><p className="design-eyebrow mb-2">{t("shell.workspace")}</p><h2>{t("ex.home.welcome", { name: user?.name ?? "" })}</h2><p>{t("ex.home.guidance")}</p></div>
        <div className="workspace-next" aria-live="polite">
          <p className="workspace-next-label">{t("ex.home.next.title")}</p>
          {nextAction ? (
            <>
              <p className="workspace-next-title"><nextAction.Icon className="size-5 shrink-0 text-theme-icon" aria-hidden="true" />{nextAction.label}</p>
              {nextAction.detail ? <p className="workspace-next-detail">{nextAction.detail}</p> : null}
              <Link href={nextAction.href} className="btn-theme mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white">{nextAction.cta}</Link>
            </>
          ) : (
            <p className="workspace-next-title">{loading ? t("ex.common.loading") : t("ex.home.next.none")}</p>
          )}
        </div>
      </section>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-medium text-foreground">
          {t("ex.home.applications")} <span className="text-theme-icon">({totalCount})</span>
        </h1>
        <Link href="/dashboard/services" className="btn-theme inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold text-white transition">
          <Plus className="size-5" aria-hidden="true" />
          {t("ex.home.newApplication")}
        </Link>
      </div>

      {error ? (
        <div role="alert" className="mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button type="button" disabled={loading} onClick={() => void loadDashboard()} className="rounded-lg border border-red-300 bg-white px-3 py-1.5 font-medium">{t("ex.common.retry")}</button>
        </div>
      ) : null}

      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-200 p-4 sm:p-5">
          <div className="relative sm:ml-auto sm:w-96">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input aria-label={t("ex.common.search")} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("ex.common.search")} className="field-input pl-10!" />
          </div>
          <div className="scrollbar-hidden flex gap-1 overflow-x-auto" role="group" aria-label={t("ex.home.applications")}>
            {filters.map((item) => (
              <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition ${filter === item ? "btn-theme text-white" : "text-gray-600 hover:bg-gray-100"}`}>
                {t(`ex.home.filter_${item}` as const)}
              </button>
            ))}
          </div>
        </div>

        {loading && applications.length === 0 ? (
          <div className="grid min-h-64 place-items-center">
            <p role="status" className="flex items-center gap-2 text-muted-foreground"><LoaderCircle className="size-5 animate-spin text-theme-icon" />{t("ex.common.loading")}</p>
          </div>
        ) : null}

        {!loading && !error && filteredApplications.length === 0 ? (
          <div className="grid min-h-64 place-items-center px-5 py-10 text-center">
            <div>
              <span className="bg-theme-tint mx-auto grid size-14 place-items-center rounded-2xl text-theme-icon"><FileCheck2 className="size-6" aria-hidden="true" /></span>
              <p className="mt-4 text-gray-600">{t("ex.home.noApplications")}</p>
            </div>
          </div>
        ) : null}

        {filteredApplications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="responsive-table w-full text-left text-sm"><caption className="sr-only">{t("ex.home.applications")}</caption>
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{t("ex.table.number")}</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{t("ex.table.reference")}</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{t("ex.table.service")}</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{t("ex.table.subservice")}</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{t("ex.table.status")}</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{t("ex.table.submittedAt")}</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{t("ex.table.action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredApplications.map((application, index) => {
                  const names = serviceNames(application, catalog);
                  const editable = ["draft", "returned", "awaiting_payment"].includes(application.status);
                  return (
                    <tr key={application.key} className="transition hover:bg-gray-50">
                      <td data-label={t("ex.table.number")} className="px-4 py-3 text-muted-foreground">{(currentPage - 1) * 15 + index + 1}</td>
                      <td data-label={t("ex.table.reference")} className="px-4 py-3 font-mono text-xs text-gray-700">{application.key.slice(0, 8).toLocaleUpperCase("fr-FR")}</td>
                      <td data-label={t("ex.table.service")} className="px-4 py-3 text-foreground">{names.service}</td>
                      <td data-label={t("ex.table.subservice")} className="px-4 py-3 text-gray-600">{names.subService}</td>
                      <td data-label={t("ex.table.status")} className="px-4 py-3"><ApplicationStatusBadge status={application.status} /></td>
                      <td data-label={t("ex.table.submittedAt")} className="whitespace-nowrap px-4 py-3 text-gray-600">{application.submitted_at ? formatDate(application.submitted_at) : <span className="text-muted-foreground">{t("ex.table.notSubmitted")}</span>}</td>
                      <td data-label={t("ex.table.action")} className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Link href={`/dashboard/applications/${application.key}`} className="btn-theme rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition">
                            {editable ? t("ex.application.continue") : t("ex.application.view")}
                          </Link>
                          {application.status === "validated" ? (
                            <button type="button" title={t("ex.receipt.download")} aria-label={t("ex.receipt.download")} disabled={downloadingReceiptKey !== null} onClick={() => void downloadReceipt(application)} className="rounded-lg border border-gray-300 p-1.5 text-gray-600 transition hover:bg-gray-100">
                              {downloadingReceiptKey === application.key ? <LoaderCircle className="size-4 animate-spin" /> : <ArrowDownToLine className="size-4" />}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}

        {lastPage > 1 ? (
          <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">Page {currentPage} / {lastPage} · {totalCount}</p>
            <div className="flex gap-2">
              <button type="button" disabled={loading || currentPage <= 1} onClick={() => void loadDashboard(currentPage - 1)} className="rounded-lg border-2 border-gray-300 px-3 py-1.5 text-xs font-medium disabled:opacity-50">{t("ex.form.previous")}</button>
              <button type="button" disabled={loading || currentPage >= lastPage} onClick={() => void loadDashboard(currentPage + 1)} className="rounded-lg border-2 border-gray-300 px-3 py-1.5 text-xs font-medium disabled:opacity-50">{t("ex.form.next")}</button>
            </div>
          </div>
        ) : null}
      </section>

      {booked.length > 0 || bookable.length > 0 || slotsOpen ? (
        <section id="appointments" className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800"><CalendarDays className="size-5 text-theme-icon" aria-hidden="true" />{t("ex.appointment.bookNow")}</h2>
          <div className="mt-3 space-y-2">
            {booked.map((application) => (
              <div key={application.key} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-4 py-3 text-sm">
                <span className="font-medium text-gray-800">{serviceNames(application, catalog).subService} · {formatDate(application.appointment?.appointment_at)}</span>
                <button type="button" disabled={loadingSlots || bookingSlotKey !== null} onClick={() => void loadAvailableSlots(application)} className="text-xs font-semibold text-theme-link underline">{t("ex.appointment.viewBooking")}</button>
              </div>
            ))}
            {bookable.map((application) => (
              <div key={application.key} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm">
                <span className="font-medium text-gray-800">{serviceNames(application, catalog).subService}</span>
                <button type="button" disabled={loadingSlots || bookingSlotKey !== null} onClick={() => void loadAvailableSlots(application)} className="btn-theme rounded-lg px-3 py-1.5 text-xs font-semibold text-white">
                  {loadingSlots && appointmentApplicationKey === application.key ? <LoaderCircle className="size-3.5 animate-spin" /> : t("ex.appointment.bookNow")}
                </button>
              </div>
            ))}
          </div>
          {appointmentApplicationKey ? (
            <div className="mt-4 rounded-lg border border-gray-200 p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-gray-700">{t("ex.appointment.bookNow")}</p>
                <button type="button" onClick={() => { setAppointmentApplicationKey(null); setAvailableSlots([]); setAppointmentError(""); }} className="text-xs font-medium text-muted-foreground hover:text-gray-800">{t("common.close")}</button>
              </div>
              {appointmentError ? <p role="alert" className="mt-2 text-xs text-red-600">{appointmentError}</p> : null}
              <div className="mt-2 space-y-2">
                {availableSlots.slice(0, 5).map((slot) => (
                  <div key={slot.key} className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2">
                    <span className="text-sm text-gray-700">{formatDate(slot.slot_date)} · {slot.start_time}</span>
                    <button type="button" disabled={bookingSlotKey !== null} onClick={() => void bookAppointment(appointmentApplicationKey, slot.key)} className="btn-theme rounded-lg px-3 py-1 text-xs font-semibold text-white">
                      {bookingSlotKey === slot.key ? <LoaderCircle className="size-3.5 animate-spin" /> : t("common.confirm")}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </ExpressShell>
  );
}
