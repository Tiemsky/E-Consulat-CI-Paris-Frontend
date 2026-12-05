"use client";

import { useState, type FormEvent } from "react";
import { Check, LoaderCircle, Search } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { EmptyBlock, ErrorBanner, Field, LoadingBlock, PageHeader, Panel, SuccessBanner, inputClass } from "@/components/shared/ui-kit";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { AuthApiError } from "@/lib/auth-api";
import type { MessageKey } from "@/lib/i18n/messages";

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

type Fee = {
  key: string;
  speed_type: "normal" | "premium";
  currency: string;
  service_fee: number;
  platform_fee: number;
  delivery_fee: number;
  effective_from: string | null;
  effective_until: string | null;
  is_active: boolean;
};
type Template = { key: string; version: number; is_draft: boolean; is_published: boolean };

type ConfigurationDetail = ConfigurationSummary & {
  application_mode: string;
  pricing_type: "paid" | "free" | "external";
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

const statuses = ["draft", "active", "inactive", "suspended"] as const;
const statusStyles: Record<string, string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-800",
  draft: "border-gray-300 bg-gray-50 text-gray-700",
  inactive: "border-gray-300 bg-gray-50 text-gray-600",
  suspended: "border-amber-200 bg-amber-50 text-amber-900",
};

function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  return <span className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyles[status] ?? statusStyles.draft}`}>{t(`svc.status.${status}` as MessageKey)}</span>;
}

function family(configuration: ConfigurationSummary): string {
  return configuration.service?.name_fr ?? configuration.service?.name ?? configuration.slug;
}

function label(configuration: ConfigurationSummary): string {
  const name = (item: NavItem) => item?.name_fr ?? item?.name;
  const parts = [name(configuration.sub_service), name(configuration.operation)].filter((part, index, all): part is string => Boolean(part) && all.indexOf(part) === index);
  return parts.length > 0 ? parts.join(" · ") : (name(configuration.service) ?? configuration.slug);
}

export function ServiceManagement() {
  const { t } = useI18n();
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const list = useApiResource<ConfigurationSummary[]>("/admin/service-configurations?per_page=100");
  const configurations = list.data ?? [];

  const needle = search.trim().toLocaleLowerCase("fr-FR");
  const filtered = configurations.filter((item) => (status === "" || item.status === status) && (needle === "" || `${label(item)} ${family(item)}`.toLocaleLowerCase("fr-FR").includes(needle)));
  const groups = new Map<string, ConfigurationSummary[]>();
  for (const item of filtered) groups.set(family(item), [...(groups.get(family(item)) ?? []), item]);

  return (
    <>
      <PageHeader eyebrow={t("nav.administration")} title={t("admin.services.title")} description={t("svc.intro")} />
      <ErrorBanner message={list.error} onRetry={() => void list.reload()} />

      <div className="grid items-start gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Panel>
          <div className="space-y-3 border-b border-gray-200 p-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input type="search" aria-label={t("svc.search")} placeholder={t("svc.search")} value={search} onChange={(event) => setSearch(event.target.value)} className={`${inputClass} pl-10`} />
            </div>
            <div className="flex items-center gap-3">
              <select aria-label={t("svc.filter.status")} value={status} onChange={(event) => setStatus(event.target.value)} className={`${inputClass} flex-1`}>
                <option value="">{t("svc.filter.status")} : {t("common.all")}</option>
                {statuses.map((item) => <option key={item} value={item}>{t(`svc.status.${item}` as MessageKey)}</option>)}
              </select>
              <span className="shrink-0 text-sm text-muted-foreground">{t("svc.count", { count: filtered.length })}</span>
            </div>
          </div>
          {list.loading && !list.data ? <LoadingBlock /> : null}
          {!list.loading && filtered.length === 0 ? <EmptyBlock message={t("common.empty")} /> : null}
          <div className="max-h-[70vh] overflow-y-auto">
            {[...groups.entries()].map(([name, items]) => (
              <section key={name} aria-label={name}>
                <h2 className="sticky top-0 z-10 border-y border-gray-200 bg-gray-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-gray-600">{name}</h2>
                <ul className="divide-y divide-gray-100">
                  {items.map((configuration) => (
                    <li key={configuration.key}>
                      <button type="button" aria-current={selected === configuration.key} onClick={() => setSelected(configuration.key)} className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-gray-50 ${selected === configuration.key ? "bg-theme-tint" : ""}`}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold leading-snug text-gray-900">{label(configuration)}</span>
                          {!configuration.has_published_form ? <span className="block text-xs text-amber-800">{t("svc.no-form")}</span> : null}
                        </span>
                        <StatusBadge status={configuration.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Panel>

        {selected ? <ConfigurationEditor key={selected} configurationKey={selected} onChanged={() => void list.reload()} /> : <Panel><EmptyBlock message={t("svc.select")} /></Panel>}
      </div>
    </>
  );
}

const emptyFee = { speed_type: "normal", currency: "EUR", service_fee: "", platform_fee: "", delivery_fee: "", effective_from: "", effective_until: "" };
const amountPattern = "[0-9]+([.,][0-9]{1,2})?";
const toMinor = (value: string) => Math.round(Number(value.replace(",", ".")) * 100);
const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString("fr-FR") : "—");

function ConfigurationEditor({ configurationKey, onChanged }: { configurationKey: string; onChanged: () => void }) {
  const { authenticatedRequest } = useAuth();
  const { t } = useI18n();
  const base = `/admin/service-configurations/${configurationKey}`;
  const detail = useApiResource<ConfigurationDetail>(base);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fee, setFee] = useState(emptyFee);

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
    const body = {
      speed_type: fee.speed_type,
      currency: fee.currency,
      service_fee: toMinor(fee.service_fee),
      platform_fee: toMinor(fee.platform_fee),
      delivery_fee: toMinor(fee.delivery_fee),
      effective_from: fee.effective_from || null,
      effective_until: fee.effective_until || null,
      is_active: true,
    };
    const ok = await mutate("fee", () => authenticatedRequest(`${base}/fees`, { method: "POST", body }), t("admin.services.fee.saved"));
    if (ok) setFee(emptyFee);
  }

  if (detail.loading && !configuration) return <Panel><LoadingBlock /></Panel>;
  if (!configuration) return <ErrorBanner message={detail.error} onRetry={() => void detail.reload()} />;

  const tr = t;
  const money = (amount: number, currency: string) => new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount / 100);

  return (
    <div className="space-y-6">
      <ErrorBanner message={error || detail.error} />
      <SuccessBanner message={message} />

      <Panel>
        <div className="space-y-2 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{family(configuration)}</p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-gray-900">{label(configuration)}</h2>
            <div className="flex items-center gap-2">
              <StatusBadge status={configuration.status} />
              <select aria-label={t("admin.services.status")} value={configuration.status} disabled={pending === "status"} onChange={(event) => void mutate("status", () => authenticatedRequest(base, { method: "PATCH", body: { status: event.target.value } }), t("admin.services.saved"))} className="h-10 rounded-md border border-input bg-white px-2.5 text-sm">
                {statuses.map((status) => <option key={status} value={status}>{tr(`svc.status.${status}` as MessageKey)}</option>)}
              </select>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{t("svc.status.help")}</p>
          <p className="text-xs text-muted-foreground">{t("svc.mode", { value: configuration.application_mode })} · {t("svc.pricing", { value: configuration.pricing_type })}</p>
        </div>
      </Panel>

      <Panel>
        <div className="space-y-3 p-5">
          <h3 className="text-base font-semibold text-gray-900">{t("svc.section.options")}</h3>
          <div className="grid gap-2.5 md:grid-cols-2">
            {toggles.map((toggle) => {
              const on = configuration[toggle];
              return (
                <label key={toggle} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${on ? "border-emerald-200 bg-emerald-50/50" : "border-gray-200 bg-white hover:bg-gray-50"}`}>
                  <input type="checkbox" role="switch" checked={on} disabled={pending === toggle} onChange={(event) => void mutate(toggle, () => authenticatedRequest(base, { method: "PATCH", body: { [toggle]: event.target.checked } }), t("admin.services.saved"))} className="mt-1 size-4" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-gray-900">{t(`svc.toggle.${toggle}` as MessageKey)}</span>
                    <span className="block text-xs leading-relaxed text-muted-foreground">{t(`svc.toggle.${toggle}.help` as MessageKey)}</span>
                  </span>
                  {pending === toggle ? <LoaderCircle className="mt-0.5 size-4 animate-spin text-muted-foreground" aria-hidden /> : on ? <Check className="mt-0.5 size-4 text-emerald-700" aria-hidden /> : null}
                </label>
              );
            })}
          </div>
        </div>
      </Panel>

      <Panel>
        <div className="space-y-4 p-5">
          <h3 className="text-base font-semibold text-gray-900">{t("svc.section.fees")}</h3>
          {configuration.service_fees.length === 0 ? <p className="text-sm text-muted-foreground">{t("svc.fee.empty")}</p> : (
            <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
              {configuration.service_fees.map((item) => (
                <li key={item.key} className={`flex flex-wrap items-center gap-3 px-4 py-3 text-sm ${item.is_active ? "" : "bg-gray-50 text-muted-foreground"}`}>
                  <span className="min-w-0 flex-1">
                    <span className="font-medium text-gray-900">{t(`svc.fee.speed.${item.speed_type}` as MessageKey)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {t("svc.fee.service")} {money(item.service_fee, item.currency)} · {t("svc.fee.platform")} {money(item.platform_fee, item.currency)} · {t("svc.fee.delivery")} {money(item.delivery_fee, item.currency)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {t("svc.fee.from")} {formatDate(item.effective_from)} · {t("svc.fee.until")} {formatDate(item.effective_until)}
                    </span>
                  </span>
                  <span className="text-base font-bold tabular-nums text-gray-900" title={t("svc.fee.total")}>{money(item.service_fee + item.platform_fee, item.currency)}</span>
                  <Button type="button" variant="outline" size="sm" disabled={pending === item.key} onClick={() => void mutate(item.key, () => authenticatedRequest(`${base}/fees/${item.key}`, { method: "PATCH", body: { is_active: !item.is_active } }), t("admin.services.fee.saved"))}>
                    {item.is_active ? t("admin.services.fee.deactivate") : t("svc.activate")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={(event) => void addFee(event)} className="space-y-3 rounded-xl bg-gray-50 p-4">
            <p className="text-xs text-muted-foreground">{t("svc.fee.replaceHint")}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label={t("svc.fee.speed")} htmlFor="fee-speed"><select id="fee-speed" value={fee.speed_type} onChange={(event) => setFee({ ...fee, speed_type: event.target.value })} className={inputClass}><option value="normal">{t("svc.fee.speed.normal")}</option><option value="premium">{t("svc.fee.speed.premium")}</option></select></Field>
              <Field label={t("svc.fee.service")} htmlFor="fee-service"><input id="fee-service" inputMode="decimal" pattern={amountPattern} required placeholder="0,00" value={fee.service_fee} onChange={(event) => setFee({ ...fee, service_fee: event.target.value })} className={inputClass} /></Field>
              <Field label={t("svc.fee.platform")} htmlFor="fee-platform"><input id="fee-platform" inputMode="decimal" pattern={amountPattern} required placeholder="0,00" value={fee.platform_fee} onChange={(event) => setFee({ ...fee, platform_fee: event.target.value })} className={inputClass} /></Field>
              <Field label={t("svc.fee.delivery")} htmlFor="fee-delivery"><input id="fee-delivery" inputMode="decimal" pattern={amountPattern} required placeholder="0,00" value={fee.delivery_fee} onChange={(event) => setFee({ ...fee, delivery_fee: event.target.value })} className={inputClass} /></Field>
              <Field label={t("svc.fee.from")} htmlFor="fee-from"><input id="fee-from" type="date" value={fee.effective_from} onChange={(event) => setFee({ ...fee, effective_from: event.target.value })} className={inputClass} /></Field>
              <Field label={t("svc.fee.until")} htmlFor="fee-until"><input id="fee-until" type="date" value={fee.effective_until} onChange={(event) => setFee({ ...fee, effective_until: event.target.value })} className={inputClass} /></Field>
              <Field label={t("admin.services.fee.currency")} htmlFor="fee-currency"><select id="fee-currency" value={fee.currency} onChange={(event) => setFee({ ...fee, currency: event.target.value })} className={inputClass}><option>EUR</option><option>XOF</option></select></Field>
              <div className="flex items-end"><Button type="submit" disabled={pending === "fee"} className="h-11 w-full rounded-xl">{pending === "fee" ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("admin.services.fee.add")}</Button></div>
            </div>
          </form>
        </div>
      </Panel>

      <Panel>
        <div className="space-y-3 p-5">
          <h3 className="text-base font-semibold text-gray-900">{t("svc.section.forms")}</h3>
          {configuration.form_templates.length === 0 ? <p className="text-sm text-muted-foreground">{t("admin.services.form.none")}</p> : (
            <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
              {configuration.form_templates.map((template) => (
                <li key={template.key} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className="flex-1 font-medium text-gray-900">{t("svc.version", { value: template.version })}</span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${template.is_published ? statusStyles.active : statusStyles.draft}`}>{template.is_published ? t("admin.services.templates.published") : t("admin.services.templates.draft")}</span>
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
