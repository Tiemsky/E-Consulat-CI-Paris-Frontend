"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { EmptyBlock, ErrorBanner, Field, LoadingBlock, PageHeader, Pagination, Panel, SuccessBanner, inputClass } from "@/components/shared/ui-kit";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { AuthApiError } from "@/lib/auth-api";

type NavItem = { name?: string; name_fr?: string } | null;

type ConfigurationSummary = {
  key: string;
  slug: string;
  status: string;
  service: NavItem;
  sub_service: NavItem;
  operation: NavItem;
  has_published_form: boolean;
};

type Fee = { key: string; rule_key: string; currency: string; amount: number; version: number; is_active: boolean };
type Template = { key: string; version: number; is_draft: boolean; is_published: boolean };

type ConfigurationDetail = ConfigurationSummary & {
  application_mode: string;
  pricing_type: string;
  payment_enabled: boolean;
  allows_third_party: boolean;
  premium_available: boolean;
  pickup_available: boolean;
  delivery_available: boolean;
  requires_esignature: boolean;
  requires_appointment: boolean;
  service_fees: Fee[];
  form_templates: Template[];
};

const toggles = [
  "payment_enabled",
  "allows_third_party",
  "premium_available",
  "pickup_available",
  "delivery_available",
  "requires_esignature",
  "requires_appointment",
] as const;

const toggleLabels: Record<(typeof toggles)[number], string> = {
  payment_enabled: "Paiement en ligne / Online payment",
  allows_third_party: "Demande pour un tiers / Third party",
  premium_available: "Traitement premium / Premium",
  pickup_available: "Retrait sur place / Pickup",
  delivery_available: "Livraison / Delivery",
  requires_esignature: "Signature électronique / E-signature",
  requires_appointment: "Rendez-vous requis / Appointment",
};

const statuses = ["draft", "published", "archived"];

function label(configuration: ConfigurationSummary): string {
  const item = configuration.operation ?? configuration.sub_service ?? configuration.service;
  return item?.name_fr ?? item?.name ?? configuration.slug;
}

export function ServiceManagement() {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const list = useApiResource<ConfigurationSummary[]>(`/admin/service-configurations?page=${page}`);
  const configurations = list.data ?? [];

  return (
    <>
      <PageHeader eyebrow={t("nav.administration")} title={t("admin.services.title")} />
      <ErrorBanner message={list.error} onRetry={() => void list.reload()} />

      <div className="grid items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Panel>
          {list.loading && !list.data ? <LoadingBlock /> : null}
          {!list.loading && configurations.length === 0 ? <EmptyBlock message={t("common.empty")} /> : null}
          <ul className="divide-y divide-gray-200">
            {configurations.map((configuration) => (
              <li key={configuration.key}>
                <button type="button" aria-current={selected === configuration.key} onClick={() => setSelected(configuration.key)} className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-gray-50 ${selected === configuration.key ? "bg-gray-50" : ""}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-gray-900">{label(configuration)}</span>
                    <span className="block truncate text-xs text-muted-foreground">{configuration.slug}</span>
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold uppercase ${configuration.status === "published" ? "bg-green-50 text-green-800" : "bg-gray-50 text-muted-foreground"}`}>{configuration.status}</span>
                </button>
              </li>
            ))}
          </ul>
          <Pagination page={list.meta?.current_page ?? page} lastPage={list.meta?.last_page ?? 1} onChange={setPage} />
        </Panel>

        {selected ? <ConfigurationEditor key={selected} configurationKey={selected} onChanged={() => void list.reload()} /> : <Panel><EmptyBlock message={t("admin.services.options")} /></Panel>}
      </div>
    </>
  );
}

function ConfigurationEditor({ configurationKey, onChanged }: { configurationKey: string; onChanged: () => void }) {
  const { authenticatedRequest } = useAuth();
  const { t } = useI18n();
  const base = `/admin/service-configurations/${configurationKey}`;
  const detail = useApiResource<ConfigurationDetail>(base);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fee, setFee] = useState({ rule_key: "", currency: "EUR", amount: 0 });

  const configuration = detail.data;

  async function mutate(id: string, task: () => Promise<unknown>, success: string) {
    setPending(id);
    setError("");
    setMessage("");
    try {
      await task();
      setMessage(success);
      await detail.reload();
      onChanged();
      return true;
    } catch (caught) {
      setError(caught instanceof AuthApiError || caught instanceof Error ? caught.message : t("common.error"));
      return false;
    } finally {
      setPending(null);
    }
  }

  async function addFee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await mutate("fee", () => authenticatedRequest(`${base}/fees`, { method: "POST", body: { ...fee, amount: Math.round(fee.amount) } }), t("admin.services.fee.saved"));
    if (ok) setFee({ rule_key: "", currency: "EUR", amount: 0 });
  }

  if (detail.loading && !configuration) return <Panel><LoadingBlock /></Panel>;
  if (!configuration) return <ErrorBanner message={detail.error} onRetry={() => void detail.reload()} />;

  return (
    <div className="space-y-6">
      <ErrorBanner message={error || detail.error} />
      <SuccessBanner message={message} />

      <Panel>
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-gray-900">{label(configuration)}</h2>
            <select aria-label={t("admin.services.status")} value={configuration.status} disabled={pending === "status"} onChange={(event) => void mutate("status", () => authenticatedRequest(base, { method: "PATCH", body: { status: event.target.value } }), t("admin.services.saved"))} className={`${inputClass} w-44`}>
              {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </div>
          <p className="text-xs text-muted-foreground">{t("admin.services.mode")}: {configuration.application_mode} · {t("admin.services.pricing")}: {configuration.pricing_type}</p>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-gray-700">{t("admin.services.options")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {toggles.map((toggle) => (
                <label key={toggle} className="flex items-center gap-2.5 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-800">
                  <input type="checkbox" checked={configuration[toggle]} disabled={pending === toggle} onChange={(event) => void mutate(toggle, () => authenticatedRequest(base, { method: "PATCH", body: { [toggle]: event.target.checked } }), t("admin.services.saved"))} className="size-4 accent-(--theme-primary)" />
                  {toggleLabels[toggle]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </Panel>

      <Panel>
        <div className="space-y-4 p-5">
          <h2 className="text-base font-semibold text-gray-900">{t("admin.services.fees")}</h2>
          <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
            {configuration.service_fees.map((item) => (
              <li key={item.key} className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate font-medium text-gray-800">{item.rule_key} <span className="text-xs text-muted-foreground">v{item.version}</span></span>
                <span className="font-semibold text-gray-900">{new Intl.NumberFormat("fr-FR", { style: "currency", currency: item.currency }).format(item.amount / 100)}</span>
                <Button type="button" variant="outline" size="sm" disabled={pending === item.key} onClick={() => void mutate(item.key, () => authenticatedRequest(`${base}/fees/${item.key}`, { method: "PATCH", body: { is_active: !item.is_active } }), t("admin.services.fee.saved"))}>
                  {item.is_active ? t("admin.services.fee.deactivate") : t("admin.users.activate")}
                </Button>
              </li>
            ))}
          </ul>
          <form onSubmit={(event) => void addFee(event)} className="grid gap-3 sm:grid-cols-[1fr_100px_140px_auto] sm:items-end">
            <Field label={t("admin.services.fee.rule")} htmlFor="fee-rule"><input id="fee-rule" required pattern="[a-z0-9_]+" maxLength={64} value={fee.rule_key} onChange={(event) => setFee({ ...fee, rule_key: event.target.value })} className={inputClass} /></Field>
            <Field label={t("admin.services.fee.currency")} htmlFor="fee-currency"><select id="fee-currency" value={fee.currency} onChange={(event) => setFee({ ...fee, currency: event.target.value })} className={inputClass}><option>EUR</option><option>XOF</option></select></Field>
            <Field label={t("admin.services.fee.amount")} htmlFor="fee-amount"><input id="fee-amount" type="number" min={0} required value={fee.amount} onChange={(event) => setFee({ ...fee, amount: Number(event.target.value) })} className={inputClass} /></Field>
            <Button type="submit" disabled={pending === "fee"} className="h-11 rounded-xl">{pending === "fee" ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("admin.services.fee.add")}</Button>
          </form>
        </div>
      </Panel>

      <Panel>
        <div className="space-y-3 p-5">
          <h2 className="text-base font-semibold text-gray-900">{t("admin.services.templates")}</h2>
          {configuration.form_templates.length === 0 ? <p className="text-sm text-muted-foreground">{t("admin.services.form.none")}</p> : (
            <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
              {configuration.form_templates.map((template) => (
                <li key={template.key} className="flex items-center gap-3 px-3.5 py-2.5 text-sm">
                  <span className="flex-1 font-medium text-gray-800">v{template.version}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold uppercase ${template.is_published ? "bg-green-50 text-green-800" : "bg-gray-50 text-muted-foreground"}`}>{template.is_published ? t("admin.services.templates.published") : t("admin.services.templates.draft")}</span>
                  {!template.is_published ? (
                    <Button type="button" variant="outline" size="sm" disabled={pending === template.key} onClick={() => void mutate(template.key, () => authenticatedRequest(`${base}/form-templates/${template.key}/publish`, { method: "POST", body: {} }), t("admin.services.saved"))}>
                      {t("admin.services.templates.publish")}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>
    </div>
  );
}
