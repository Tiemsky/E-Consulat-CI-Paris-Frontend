"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowDownToLine,
  CalendarDays,
  Check,
  CircleAlert,
  Clock3,
  FileCheck2,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Search,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton } from "@/components/auth/auth-form";
import { NotificationMenu } from "@/components/dashboard/notification-menu";
import { LanguageSwitcher } from "@/components/i18n/locale-provider";
import { useRoleGuard } from "@/hooks/use-role-guard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

const filters = [
  { key: "all", label: "Toutes" },
  { key: "in_progress", label: "En cours" },
  { key: "draft", label: "Brouillons" },
  { key: "returned", label: "À compléter" },
  { key: "completed", label: "Terminées" },
] as const;

type FilterKey = (typeof filters)[number]["key"];

const statusPresentation: Record<ApplicationStatus, { label: string; className: string }> = {
  draft: { label: "Brouillon", className: "border-[#d9e2da] bg-[#f4f7f3] text-[#526456]" },
  awaiting_payment: { label: "Paiement attendu", className: "border-[#f2d4a7] bg-[#fff7e9] text-[#9a5a12]" },
  submitted: { label: "Déposée", className: "border-[#cfe2f4] bg-[#f0f7fd] text-[#27608a]" },
  in_review: { label: "En instruction", className: "border-[#cfe2f4] bg-[#f0f7fd] text-[#27608a]" },
  returned: { label: "À compléter", className: "border-[#f2d4a7] bg-[#fff7e9] text-[#9a5a12]" },
  approved: { label: "Approuvée", className: "border-[#cce6d4] bg-[#eff9f1] text-[#267040]" },
  rejected: { label: "Refusée", className: "border-[#f1d0cc] bg-[#fff3f1] text-[#a33d33]" },
  accepted: { label: "Acceptée", className: "border-[#cce6d4] bg-[#eff9f1] text-[#267040]" },
  validated: { label: "Validée", className: "border-[#cce6d4] bg-[#eff9f1] text-[#267040]" },
};

function responseData<T>(response: ApiEnvelope<T>): T | undefined {
  return response.data;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Date à venir";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date à venir";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function serviceLabel(application: CitizenApplication, catalog: ServiceConfiguration[]): string {
  const config = catalog.find((item) => item.key === application.service_configuration_key);
  const item = config?.operation ?? config?.sub_service ?? config?.service;
  return item?.name_fr ?? item?.name ?? config?.slug ?? "Démarche consulaire";
}

function isProcessing(status: ApplicationStatus): boolean {
  return ["awaiting_payment", "submitted", "in_review", "approved", "accepted"].includes(status);
}

function isComplete(status: ApplicationStatus): boolean {
  return ["validated", "rejected"].includes(status);
}

function isActionRequired(application: CitizenApplication): boolean {
  return application.status === "returned" || application.status === "awaiting_payment";
}

function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const presentation = statusPresentation[status] ?? statusPresentation.submitted;
  return (
    <Badge variant="outline" className={`h-6 rounded-full px-2.5 font-semibold ${presentation.className}`}>
      {presentation.label}
    </Badge>
  );
}

export function CitizenDashboard({ view = "overview" }: { view?: "overview" | "applications" }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isCheckingSession, authenticatedRequest, authenticatedDownload, signOut } = useAuth();
  const [applications, setApplications] = useState<CitizenApplication[]>([]);
  const [catalog, setCatalog] = useState<ServiceConfiguration[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [expandedApplicationKey, setExpandedApplicationKey] = useState<string | null>(null);
  const [downloadingReceiptKey, setDownloadingReceiptKey] = useState<string | null>(null);
  const [appointmentApplicationKey, setAppointmentApplicationKey] = useState<string | null>(null);
  const [availableSlots, setAvailableSlots] = useState<Array<{ key: string; slot_date: string; start_time: string }>>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingSlotKey, setBookingSlotKey] = useState<string | null>(null);
  const [appointmentError, setAppointmentError] = useState("");

  const allowed = useRoleGuard(["citizen"]);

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

  const counts = useMemo(() => ({
    total: totalCount,
    processing: applications.filter((item) => isProcessing(item.status)).length,
    drafts: applications.filter((item) => item.status === "draft").length,
    actions: applications.filter(isActionRequired).length,
  }), [applications, totalCount]);

  const filteredApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("fr-FR");
    return applications.filter((application) => {
      const matchesFilter = filter === "all"
        || (filter === "in_progress" && isProcessing(application.status))
        || (filter === "draft" && application.status === "draft")
        || (filter === "returned" && isActionRequired(application))
        || (filter === "completed" && isComplete(application.status));
      const matchesQuery = !normalizedQuery
        || serviceLabel(application, catalog).toLocaleLowerCase("fr-FR").includes(normalizedQuery)
        || application.key.toLocaleLowerCase("fr-FR").includes(normalizedQuery)
        || statusPresentation[application.status]?.label.toLocaleLowerCase("fr-FR").includes(normalizedQuery);
      return matchesFilter && matchesQuery;
    });
  }, [applications, catalog, filter, query]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      router.replace("/login");
    } catch {
      setError("La déconnexion n’a pas abouti. Réessayez.");
    } finally {
      setSigningOut(false);
    }
  }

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

  if (isCheckingSession || !user || !allowed) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f8f2] px-4">
        <p role="status" className="inline-flex items-center gap-3 text-sm font-medium text-[#53675b]">
          <LoaderCircle className="size-5 animate-spin text-[#087a43]" aria-hidden="true" />
          Vérification de votre session…
        </p>
      </main>
    );
  }

  const activeView = view === "applications" || pathname === "/dashboard/applications" ? "applications" : "overview";

  return (
    <div className="min-h-screen bg-[#f6f7f2] text-[#263a2d]">
      {mobileMenuOpen ? <button aria-label="Fermer le menu" className="fixed inset-0 z-40 bg-[#10291e]/45 lg:hidden" onClick={() => setMobileMenuOpen(false)} /> : null}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-[#143d2b] text-white shadow-[18px_0_48px_-30px_rgba(17,44,29,.6)] transition-transform lg:translate-x-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-6">
          <Link href="/dashboard" className="flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
            <span className="grid size-11 place-items-center overflow-hidden rounded-2xl bg-white text-[11px] font-black tracking-tight text-[#173c2b] shadow-sm">
              <span className="relative flex h-full w-full items-center justify-center"><span className="absolute inset-y-0 left-0 w-1/3 bg-[#f28e2b]" /><span className="absolute inset-y-0 right-0 w-1/3 bg-[#13834b]" /><span className="relative rounded-full bg-white px-1 py-1">CI</span></span>
            </span>
            <span className="leading-tight"><span className="block text-[16px] font-bold tracking-[-.04em]">e-Consulat</span><span className="mt-1 block text-[9px] font-semibold tracking-[.15em] text-white/55">CÔTE D’IVOIRE · PARIS</span></span>
          </Link>
          <Button variant="ghost" size="icon" aria-label="Fermer le menu" className="text-white hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setMobileMenuOpen(false)}><X className="size-5" /></Button>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-white/45">Mon espace</p>
          <nav aria-label="Navigation du tableau de bord" className="space-y-1"><Link href="/dashboard/services" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/80 hover:bg-white/10"><FilePlus2 className="size-[18px]" />Services consulaires</Link>
            <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${activeView === "overview" ? "bg-white/14 text-white shadow-inner" : "text-white/70 hover:bg-white/8 hover:text-white"}`}><LayoutDashboard className="size-[18px]" aria-hidden="true" />Vue d’ensemble</Link>
            <Link href="/dashboard/applications" onClick={() => setMobileMenuOpen(false)} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${activeView === "applications" ? "bg-white/14 text-white shadow-inner" : "text-white/70 hover:bg-white/8 hover:text-white"}`}><FileText className="size-[18px]" aria-hidden="true" />Mes démarches{counts.total > 0 ? <span className="ml-auto rounded-full bg-white/12 px-2 py-0.5 text-[11px]">{counts.total}</span> : null}</Link>
            <a href="#appointments" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/70 transition hover:bg-white/8 hover:text-white"><CalendarDays className="size-[18px]" aria-hidden="true" />Rendez-vous</a>
          </nav>
        </div>

        <div className="mt-8 px-4">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-white/45">Mon compte</p>
          <Link href="/dashboard/security" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/70 transition hover:bg-white/8 hover:text-white"><Settings2 className="size-[18px]" aria-hidden="true" />Sécurité</Link>
        </div>

        <div className="mt-auto p-4">
          <div className="mb-3 rounded-2xl border border-white/10 bg-white/[.06] p-3.5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f2a847] text-sm font-bold text-[#25392a]">{user.name.trim().charAt(0).toLocaleUpperCase("fr-FR")}</span>
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{user.name}</span><span className="mt-0.5 block truncate text-xs text-white/55">{user.email}</span></span>
            </div>
          </div>
          <AsyncButton type="button" variant="secondary" pending={signingOut} pendingLabel="Déconnexion…" onClick={() => void handleSignOut()}><span className="inline-flex items-center gap-2"><LogOut className="size-4" aria-hidden="true" />Se déconnecter</span></AsyncButton>
        </div>
      </aside>

      <main className="min-h-screen lg:pl-[270px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#e8e9e1] bg-[#fffefa]/90 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" aria-label="Ouvrir le menu" className="size-10 rounded-xl border-[#e3e7df] bg-white lg:hidden" onClick={() => setMobileMenuOpen(true)}><Menu className="size-5" /></Button>
            <div><p className="hidden text-[10px] font-semibold uppercase tracking-[.14em] text-[#879187] sm:block">Consulat général de Côte d’Ivoire à Paris</p><p className="text-sm font-semibold text-[#263a2d] sm:mt-1">Espace usager</p></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <NotificationMenu />
            <Link href="/dashboard/security" aria-label="Paramètres de sécurité" title="Paramètres de sécurité" className="grid size-10 place-items-center rounded-xl border border-[#e3e7df] bg-white text-[#52675a] transition hover:bg-[#f5f8f3] hover:text-[#176039]"><Settings2 className="size-[18px]" /></Link>
            <span className="hidden h-8 w-px bg-[#e7e9e2] sm:block" />
            <span className="hidden max-w-40 truncate text-sm font-semibold text-[#415348] sm:block">{user.name}</span>
            <span className="grid size-9 place-items-center rounded-full bg-[#e4efe5] text-sm font-bold text-[#21623b] sm:hidden">{user.name.charAt(0).toLocaleUpperCase("fr-FR")}</span>
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-6 sm:px-7 sm:pt-8 lg:px-10 lg:pt-10">
          <section className="relative isolate overflow-hidden rounded-[26px] bg-[#173c2b] px-6 py-7 text-white shadow-[0_18px_44px_-32px_rgba(12,54,33,.65)] sm:px-8 sm:py-8 lg:px-10 lg:py-9">
            <div className="absolute -right-14 -top-28 -z-10 size-80 rounded-full border-[52px] border-white/[.035]" />
            <div className="absolute -bottom-44 right-44 -z-10 size-72 rounded-full bg-[#f28e2b]/10 blur-3xl" />
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <Badge className="mb-4 gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-wide text-white hover:bg-white/10"><ShieldCheck className="size-3.5" />Espace sécurisé</Badge>
                <p className="text-sm font-medium text-white/70">Votre espace personnel</p>
                <h1 className="mt-1 text-[clamp(1.75rem,4vw,2.65rem)] font-semibold tracking-[-.045em]">Bonjour {user.name.split(" ")[0]}</h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-white/72">Suivez vos démarches, retrouvez vos prochaines étapes et gardez vos documents à portée de main.</p>
              </div>
              <Link href="/dashboard/services" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#f39a38] px-4 text-sm font-bold text-[#2d321e] shadow-[0_10px_20px_-12px_rgba(0,0,0,.5)] transition hover:bg-[#ffab4e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><FilePlus2 className="size-4" />Nouvelle démarche<ArrowRight className="size-4" /></Link>
            </div>
          </section>

          {error ? <div role="alert" className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#f0d3cf] bg-[#fff5f3] p-4 text-sm text-[#8f342d] sm:flex-row sm:items-center sm:justify-between"><span className="inline-flex items-start gap-2"><CircleAlert className="mt-0.5 size-4 shrink-0" />{error}</span><Button variant="outline" size="sm" disabled={loading} onClick={() => void loadDashboard()} className="border-[#e7c5c0] bg-white text-[#8f342d]">{loading ? <LoaderCircle className="size-4 animate-spin" /> : "Réessayer"}</Button></div> : null}

          <section aria-label="Résumé de vos démarches" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Mes démarches" value={loading ? "—" : counts.total} detail="Tous vos dossiers" icon={<FileText />} tone="green" />
            <SummaryCard label="En cours" value={loading ? "—" : counts.processing} detail="En traitement au consulat" icon={<Clock3 />} tone="blue" />
            <SummaryCard label="Brouillons" value={loading ? "—" : counts.drafts} detail="À reprendre à votre rythme" icon={<FilePlus2 />} tone="orange" />
            <SummaryCard label="Action requise" value={loading ? "—" : counts.actions} detail="À compléter ou à régler" icon={<CircleAlert />} tone={counts.actions ? "orange" : "green"} emphasized={counts.actions > 0} />
          </section>

          <div className="mt-7 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
            <section id="applications" className="min-w-0 scroll-mt-24">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#8b9488]">Votre suivi</p><h2 className="mt-1 text-xl font-semibold tracking-[-.03em] text-[#23392b]">{activeView === "applications" ? "Toutes mes démarches" : "Démarches récentes"}</h2></div>
                <Button variant="outline" size="sm" disabled={loading} onClick={() => void loadDashboard()} className="h-9 gap-2 self-start rounded-xl border-[#e1e6dd] bg-white text-[#476051] sm:self-auto">{loading ? <><LoaderCircle className="size-3.5 animate-spin" />Actualisation…</> : "Actualiser"}</Button>
              </div>

              <Card className="rounded-[22px] border-0 bg-white shadow-[0_10px_32px_-26px_rgba(28,54,38,.36)] ring-1 ring-[#e8ebe4]">
                <CardContent className="px-0 py-0">
                  <div className="flex flex-col gap-4 border-b border-[#edf0e9] px-4 py-4 sm:px-5">
                    <div className="relative"><Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8d988e]" /><input aria-label="Rechercher une démarche" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une démarche ou une référence" className="h-11 w-full rounded-xl border border-[#e5e9e1] bg-[#fbfcf9] pl-10 pr-4 text-sm outline-none transition placeholder:text-[#9ba59a] focus:border-[#16824a] focus:ring-4 focus:ring-[#16824a]/10" /></div>
                    <div className="flex gap-1 overflow-x-auto pb-0.5" role="tablist" aria-label="Filtrer les démarches">
                      {filters.map((item) => <button key={item.key} type="button" role="tab" aria-selected={filter === item.key} onClick={() => setFilter(item.key)} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${filter === item.key ? "bg-[#e9f3eb] text-[#176039]" : "text-[#7b877d] hover:bg-[#f5f7f3] hover:text-[#334c3c]"}`}>{item.label}{item.key === "all" && !loading ? <span className="ml-1.5 text-[10px] opacity-65">{counts.total}</span> : null}</button>)}
                    </div>
                  </div>

                  {loading && applications.length === 0 ? <div className="grid min-h-64 place-items-center px-4"><div className="text-center"><LoaderCircle className="mx-auto size-7 animate-spin text-[#16824a]" /><p className="mt-3 text-sm font-medium text-[#66766a]">Chargement de vos démarches…</p></div></div> : null}

                  {!loading && !error && filteredApplications.length === 0 ? <div className="grid min-h-64 place-items-center px-5 py-10 text-center"><span className="grid size-14 place-items-center rounded-2xl bg-[#f0f5ef] text-[#528060]"><FileCheck2 className="size-6" /></span><h3 className="mt-4 text-base font-semibold text-[#33483a]">{applications.length === 0 ? "Aucune démarche pour le moment" : "Aucun résultat"}</h3><p className="mt-1 max-w-sm text-sm leading-6 text-[#7d897f]">{applications.length === 0 ? "Choisissez un service consulaire pour commencer votre première demande." : "Essayez avec un autre mot-clé ou changez le filtre sélectionné."}</p>{applications.length === 0 ? <Link href="/dashboard/services" className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#087a43] px-4 text-sm font-semibold text-white transition hover:bg-[#06683a]">Voir les services<ArrowRight className="size-4" /></Link> : null}</div> : null}

                  {filteredApplications.length > 0 ? <div className="divide-y divide-[#edf0e9]">
                    {filteredApplications.slice(0, activeView === "overview" ? 5 : undefined).map((application) => {
                      const label = serviceLabel(application, catalog);
                      const createdAt = application.submitted_at ?? application.updated_at ?? application.created_at;
                      const isExpanded = expandedApplicationKey === application.key;
                      const canPayOnline = application.status === "awaiting_payment" && Boolean(application.external_payment?.url);
                      return <article key={application.key} className="transition hover:bg-[#fbfcf9]">
                        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eef5ef] text-[#38714a]"><FileText className="size-[18px]" /></span>
                          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-semibold text-[#2b4032]">{label}</h3><ApplicationStatusBadge status={application.status} /></div><p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-[#879187]"><span>Réf. {application.key.slice(0, 8).toLocaleUpperCase("fr-FR")}</span><span aria-hidden="true">·</span><span>{formatDate(createdAt)}</span></p>{application.appointment?.appointment_at ? <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#327349]"><CalendarDays className="size-3.5" />Rendez-vous le {formatDate(application.appointment.appointment_at)}</p> : null}</div>
                          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">{application.status === "validated" ? <Button type="button" variant="outline" size="icon" aria-label="Télécharger le récépissé PDF" title="Télécharger le récépissé PDF" disabled={downloadingReceiptKey !== null} onClick={() => void downloadReceipt(application)} className="size-9 rounded-xl border-[#e3e8e0] text-[#617368]">{downloadingReceiptKey === application.key ? <LoaderCircle className="size-4 animate-spin" /> : <ArrowDownToLine className="size-4" />}</Button> : null}{canPayOnline ? <a href={application.external_payment?.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#087a43] px-3 text-xs font-semibold text-white transition hover:bg-[#06683a]">Payer en ligne<ArrowRight className="size-3.5" /></a> : null}<Button type="button" variant="outline" size="sm" aria-expanded={isExpanded} onClick={() => setExpandedApplicationKey(isExpanded ? null : application.key)} className="h-9 gap-1.5 rounded-xl border-[#e0e7df] bg-white px-3 text-xs font-semibold text-[#3b6047] hover:border-[#b9d2bf] hover:bg-[#f4f8f3]">{isExpanded ? "Masquer" : "Détails"}<ArrowRight className={`size-3.5 transition-transform ${isExpanded ? "rotate-90" : ""}`} /></Button></div>
                        </div>
                        {isExpanded ? <div className="mx-4 mb-4 rounded-xl border border-[#e7ece5] bg-[#f8faf7] p-4 sm:mx-5 sm:ml-[76px]"><Link href={`/dashboard/applications/${application.key}`} className="mb-4 inline-block font-semibold text-[#087a43] underline">{["draft","returned"].includes(application.status)?"Reprendre mon dossier":"Consulter mon dossier"} →</Link><div className="grid gap-4 text-sm sm:grid-cols-2"><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#89948a]">Prestation</p><p className="mt-1 font-semibold text-[#334a39]">{label}</p></div><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#89948a]">État du dossier</p><div className="mt-1"><ApplicationStatusBadge status={application.status} /></div></div><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#89948a]">Référence</p><p className="mt-1 font-mono text-xs text-[#45594a]">{application.key}</p></div><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#89948a]">Dernière étape</p><p className="mt-1 text-[#45594a]">{application.appointment?.appointment_at ? `Rendez-vous le ${formatDate(application.appointment.appointment_at)}` : application.submitted_at ? `Dossier déposé le ${formatDate(application.submitted_at)}` : "Dossier en préparation"}</p></div></div>{canPayOnline ? <a href={application.external_payment?.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#087a43] px-4 text-xs font-semibold text-white transition hover:bg-[#06683a]">Accéder au paiement externe<ArrowRight className="size-4" /></a> : null}</div> : null}
                      </article>;
                    })}
                  </div> : null}

                  {activeView === "overview" && filteredApplications.length > 5 ? <div className="border-t border-[#edf0e9] px-5 py-3.5 text-center"><Link href="/dashboard/applications" className="inline-flex items-center gap-2 text-sm font-semibold text-[#176039] hover:text-[#0b4d2b]">Voir toutes mes démarches<ArrowRight className="size-4" /></Link></div> : null}
                  {activeView === "applications" && lastPage > 1 ? <div className="flex flex-col gap-3 border-t border-[#edf0e9] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"><p className="text-xs text-[#869188]">Page {currentPage} sur {lastPage} · {totalCount} démarches</p><div className="flex items-center gap-2"><Button type="button" variant="outline" size="sm" disabled={loading || currentPage <= 1} onClick={() => void loadDashboard(currentPage - 1)} className="h-9 rounded-lg border-[#e1e6dd] bg-white px-3 text-xs text-[#476051]">Précédent</Button><Button type="button" variant="outline" size="sm" disabled={loading || currentPage >= lastPage} onClick={() => void loadDashboard(currentPage + 1)} className="h-9 rounded-lg border-[#e1e6dd] bg-white px-3 text-xs text-[#476051]">Suivant</Button></div></div> : null}
                </CardContent>
              </Card>
            </section>

            <aside className="space-y-5">
              <Card id="appointments" className="scroll-mt-24 rounded-[22px] border-0 bg-white shadow-[0_10px_32px_-26px_rgba(28,54,38,.36)] ring-1 ring-[#e8ebe4]">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between"><span className="grid size-10 place-items-center rounded-xl bg-[#fff4e5] text-[#bc751d]"><CalendarDays className="size-[18px]" /></span><span className="rounded-full bg-[#f4f6f1] px-2.5 py-1 text-[10px] font-semibold text-[#7b897d]">Mon suivi</span></div>
                  <h2 className="mt-4 text-base font-semibold text-[#2b4032]">Mes rendez-vous</h2>
                  {applications.some((application) => application.appointment?.appointment_at) ? <div className="mt-3 space-y-2">{applications.filter((application) => application.appointment?.appointment_at).slice(0, 2).map((application) => <div key={application.key} className="rounded-xl border border-[#e8ede6] bg-[#fbfcfa] p-3"><p className="text-xs font-semibold text-[#3a5543]">{serviceLabel(application, catalog)}</p><p className="mt-1 flex items-center gap-1.5 text-xs text-[#77857a]"><CalendarDays className="size-3.5" />{formatDate(application.appointment?.appointment_at)}</p><Button type="button" variant="ghost" size="sm" disabled={loadingSlots || bookingSlotKey !== null} onClick={() => void loadAvailableSlots(application)} className="mt-2 h-7 px-1.5 text-[11px] font-semibold text-[#327349]">{loadingSlots && appointmentApplicationKey === application.key ? <LoaderCircle className="size-3.5 animate-spin" /> : "Modifier le créneau"}</Button></div>)}</div> : <p className="mt-1.5 text-sm leading-6 text-[#7b887e]">Vos rendez-vous apparaîtront ici après la réservation d’un créneau.</p>}
                  {applications.filter((application) => application.status === "validated" && !application.appointment?.appointment_at && catalog.find((item) => item.key === application.service_configuration_key)?.requires_appointment).map((application) => <div key={application.key} className="mt-3 rounded-xl border border-[#f0dfc4] bg-[#fffaf1] p-3"><p className="text-xs font-semibold text-[#665032]">{serviceLabel(application, catalog)}</p><p className="mt-1 text-xs leading-5 text-[#89744e]">Votre dossier est validé. Choisissez un créneau au consulat.</p><Button type="button" size="sm" disabled={loadingSlots || bookingSlotKey !== null} onClick={() => void loadAvailableSlots(application)} className="mt-3 h-9 gap-2 rounded-lg bg-[#087a43] px-3 text-xs font-semibold text-white hover:bg-[#06683a]">{loadingSlots && appointmentApplicationKey === application.key ? <><LoaderCircle className="size-3.5 animate-spin" />Recherche…</> : "Choisir un créneau"}</Button></div>)}
                  {appointmentApplicationKey ? <div className="mt-3 rounded-xl border border-[#e7ece5] bg-[#f8faf7] p-3"><div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold text-[#334a39]">Créneaux disponibles</p><button type="button" onClick={() => { setAppointmentApplicationKey(null); setAvailableSlots([]); setAppointmentError(""); }} className="text-xs font-medium text-[#748277] hover:text-[#254633]">Fermer</button></div>{appointmentError ? <p role="alert" className="mt-2 text-xs leading-5 text-[#a33d33]">{appointmentError}</p> : null}{!loadingSlots && availableSlots.length === 0 && !appointmentError ? <p className="mt-2 text-xs leading-5 text-[#77857a]">Aucun créneau disponible pour le moment. Revenez consulter les disponibilités.</p> : null}<div className="mt-2 space-y-2">{availableSlots.slice(0, 5).map((slot) => <div key={slot.key} className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-2"><span className="text-xs font-medium text-[#506253]">{formatDate(slot.slot_date)} · {slot.start_time}</span><Button type="button" size="sm" disabled={bookingSlotKey !== null} onClick={() => void bookAppointment(appointmentApplicationKey, slot.key)} className="h-8 gap-1.5 rounded-lg bg-[#087a43] px-2.5 text-[11px] font-semibold text-white hover:bg-[#06683a]">{bookingSlotKey === slot.key ? <LoaderCircle className="size-3.5 animate-spin" /> : "Réserver"}</Button></div>)}</div></div> : null}
                </CardContent>
              </Card>

              <Card className="overflow-hidden rounded-[22px] border-0 bg-[#eaf2e9] shadow-none ring-1 ring-[#dce9dd]">
                <CardContent className="p-5">
                  <span className="grid size-10 place-items-center rounded-xl bg-white/80 text-[#347247]"><ShieldCheck className="size-[18px]" /></span>
                  <h2 className="mt-4 text-base font-semibold text-[#284832]">Un espace protégé</h2>
                  <p className="mt-1.5 text-sm leading-6 text-[#607665]">Vos démarches et vos informations personnelles sont accessibles dans votre espace sécurisé.</p>
                  <Link href="/dashboard/security" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#176039] hover:text-[#0d4d2d]">Gérer la sécurité<ArrowRight className="size-4" /></Link>
                </CardContent>
              </Card>

              <div className="flex items-center gap-2 px-1 text-xs leading-5 text-[#89938a]"><Check className="size-4 shrink-0 text-[#3a8b55]" />Portail officiel du Consulat général à Paris</div>
            </aside>
          </div>
          <footer className="mt-10 flex flex-col gap-2 border-t border-[#e6e9e1] pt-5 text-xs text-[#89938a] sm:flex-row sm:items-center sm:justify-between"><span>© {new Date().getFullYear()} Consulat général de Côte d’Ivoire à Paris</span><span>Un service consulaire en ligne, à votre rythme.</span></footer>
        </div>
      </main>
    </div>
  );
}

function SummaryCard({ label, value, detail, icon, tone, emphasized = false }: { label: string; value: number | string; detail: string; icon: React.ReactNode; tone: "green" | "blue" | "orange"; emphasized?: boolean }) {
  const tones = {
    green: "bg-[#eaf4ec] text-[#35744a]",
    blue: "bg-[#edf4fa] text-[#3b7194]",
    orange: "bg-[#fff3e3] text-[#b87825]",
  };
  return <Card className={`rounded-[20px] border-0 bg-white shadow-[0_8px_24px_-22px_rgba(28,54,38,.4)] ring-1 ${emphasized ? "ring-[#f0d5ad]" : "ring-[#e8ebe4]"}`}><CardContent className="p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-[#7c897e]">{label}</p><p className="mt-2 text-[28px] leading-none font-semibold tracking-[-.06em] text-[#233a2b]">{value}</p></div><span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>{icon}</span></div><p className="mt-3 text-xs text-[#929b91]">{detail}</p></CardContent></Card>;
}
