"use client";
import { intlTag } from "@/lib/i18n/translate";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton } from "@/components/auth/auth-form";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock,
  Eye,
  CreditCard,
  ExternalLink,
  FileText,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
  Truck,
  Upload,
  User,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { configurationLabel, localized } from "@/lib/localized";
import type { MessageKey } from "@/lib/i18n/messages";
import { PHOTO_KEY_RE, PhotoCropperModal } from "@/components/express/photo-cropper-modal";
import { DocumentPreviewPanel } from "@/components/shared/document-preview-panel";
import { useDocumentPreview } from "@/hooks/use-document-preview";
import { extensionFor } from "@/lib/document-preview";
import { authRequest } from "@/lib/auth-api";
import { ApplicationTracking } from "./application-tracking";
import { DateField } from "@/components/shared/date-field";
import { ApplicationPayment } from "./application-payment";
import { Modal } from "@/components/shared/modal";
import { JourneyShell } from "./journey-shell";
import type { Configuration } from "./service-catalog";
type Payload = Record<string, unknown>;
type Condition = {
  field?: string;
  operator?: string;
  value?: unknown;
  conditions?: Condition[];
};
type Field = {
  display_order?: number;
  column_span?: number;
  validation?: { isRequired?: boolean };
  field_key: string;
  type: string;
  label_fr?: string;
  label_en?: string;
  label?: string;
  help_text_fr?: string;
  help_text_en?: string;
  description_fr?: string;
  description_en?: string;
  laravel_rules?: string[];
  conditional?: Condition;
  options?: Array<{ disabled?: boolean; coming_soon?: boolean; value: string; label_fr?: string; label_en?: string; label?: string; description_fr?: string; description_en?: string }>;
  sub_fields?: Field[];
  source?: string;
};
type Step = {
  title_fr?: string;
  title_en?: string;
  icon?: string;
  slug: string;
  enabled?: boolean;
  contributes_to_payload?: boolean;
  fields: Field[];
};
/** Mention de retrait propre au formulaire (ex. CNI : retrait après SMS ou WhatsApp du Consulat). */
function pickupHelp(step: Step, locale: string): string | undefined {
  const option = step.fields.find((field) => field.field_key === "delivery_type")?.options?.find((item) => item.value === "pickup");
  return (locale === "en" ? option?.description_en : option?.description_fr) || undefined;
}

type EmbassyPayment = { links?: Array<{ label_fr: string; label_en: string; url: string }>; url: string; provider: string; qr_payload?: string; receipt_field_key?: string };
type Application = {
  key: string;
  status: string;
  payload: Payload;
  form_schema: { steps: Step[] };
  service_configuration_key: string;
  documents: Array<{ key: string; field_key: string; mime_type?: string; size?: number }>;
  external_payment?: EmbassyPayment | null;
  embassy_payment?: EmbassyPayment | null;
  external_payment_links?: Array<{ label_fr: string; label_en: string; url: string }>;
  speed_type: string;
  delivery_type: string;
  pickup_available?: boolean;
  delivery_available?: boolean;
  delivery_coming_soon?: boolean;
  applicant_capacity: string;
  delivery_address?: Payload;
  third_party_details?: Payload;
};
/** Devis renvoyé par `/applications/{key}/pricing` et `/service-configurations/{key}/pricing/quote`. */
type Quote = {
  fee_key?: string;
  currency: string;
  service_amount_minor: number;
  platform_amount_minor: number;
  delivery_amount_minor: number;
  total_amount_minor: number;
  speed_type: string;
  delivery_type: string;
  /** Montants (unités mineures) indexés par la `source` `fee.*` des champs `display`. */
  display?: Record<string, number>;
  delivery_coming_soon?: boolean;
};
const formatMoney = (minor: number, currency: string) =>
  new Intl.NumberFormat(intlTag(), { style: "currency", currency }).format(minor / 100);
/** Montant d'un champ `display` dont la `source` est de la forme `fee.*`. */
function feeSourceAmount(source: string | undefined, quote: Quote | null): number | null {
  if (!quote || !source?.startsWith("fee.")) return null;
  const mapped = quote.display?.[source];
  if (typeof mapped === "number") return mapped;
  if (quote.delivery_coming_soon && (source === "fee.delivery_fee" || source === "fee.total_with_delivery")) return null;
  switch (source) {
    case "fee.service_fee":
      return quote.service_amount_minor;
    case "fee.platform_fee":
      return quote.platform_amount_minor;
    case "fee.delivery_fee":
      return quote.delivery_amount_minor;
    case "fee.total":
    case "fee.total_with_delivery":
      return quote.total_amount_minor;
    default:
      return null;
  }
}
function FeeSummary({ quote }: { quote: Quote | null }) {
  const { t } = useI18n();
  if (!quote) return null;
  const rows: Array<[string, number, boolean]> = [
    [t("ex.fee.service"), quote.service_amount_minor, false],
    [t("ex.fee.platform"), quote.platform_amount_minor, false],
    ...(quote.delivery_type === "delivery" && !quote.delivery_coming_soon ? ([[t("ex.fee.delivery"), quote.delivery_amount_minor, false]] as Array<[string, number, boolean]>) : []),
    [t("ex.fee.total"), quote.total_amount_minor, true],
  ];
  return (
    <dl className="bg-theme-soft border-theme-strong col-span-12 space-y-1.5 rounded-xl border px-4 py-3 text-sm">
      {rows.map(([label, amount, strong]) => (
        <div key={label} className={`flex items-center justify-between ${strong ? "border-t border-gray-300 pt-2 text-base font-bold text-gray-800" : "text-gray-700"}`}>
          <dt>{label}</dt>
          <dd className="tabular-nums">{formatMoney(amount, quote.currency)}</dd>
        </div>
      ))}
    </dl>
  );
}
function visible(condition: Condition | undefined, payload: Payload): boolean {
  if (!condition) return true;
  if (condition.conditions)
    return condition.operator === "or"
      ? condition.conditions.some((c) => visible(c, payload))
      : condition.conditions.every((c) => visible(c, payload));
  const a = payload[condition.field ?? ""],
    b = condition.value;
  switch (condition.operator) {
    case "eq":
    case "equals":
      return a === b;
    case "neq":
    case "not_equals":
      return a !== b;
    case "in":
      return Array.isArray(b) && b.includes(a);
    case "not_in":
      return Array.isArray(b) && !b.includes(a);
    case "exists":
    case "hasValue":
      return a != null && a !== "";
    case "not_exists":
      return a == null || a === "";
    case "greater_than":
      return Number(a) > Number(b);
    case "greater_than_or_equal":
      return Number(a) >= Number(b);
    case "less_than":
      return Number(a) < Number(b);
    case "less_than_or_equal":
      return Number(a) <= Number(b);
    case "contains":
      return String(a ?? "")
        .toLowerCase()
        .includes(String(b).toLowerCase());
    case "not_contains":
      return !String(a ?? "")
        .toLowerCase()
        .includes(String(b).toLowerCase());
    case "between":
      return (
        Array.isArray(b) &&
        Number(a) >= Number(b[0]) &&
        Number(a) <= Number(b[1])
      );
    case "isMinor":
    case "isAdult": {
      const d = new Date(String(a));
      const now = new Date();
      const age =
        now.getFullYear() -
        d.getFullYear() -
        Number(
          now.getMonth() < d.getMonth() ||
            (now.getMonth() === d.getMonth() && now.getDate() < d.getDate()),
        );
      return condition.operator === "isMinor" ? age < 18 : age >= 18;
    }
    default:
      return true;
  }
}
export function ApplicationJourney({
  applicationKey,
}: {
  applicationKey: string;
}) {
  const { user, isCheckingSession, authenticatedRequest, authenticatedDownload } = useAuth();
  const { t, locale } = useI18n();
  const router = useRouter();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const preview = useDocumentPreview((documentKey) => authenticatedDownload(`/applications/${applicationKey}/documents/${documentKey}`));
  const [cropTarget, setCropTarget] = useState<{ field: string; file: File } | null>(null);
  const statusLabel = (status: string) => {
    const translated = t(`ex.status.${status}` as never);
    return translated === `ex.status.${status}` ? status : translated;
  };
  const [app, setApp] = useState<Application | null>(null);
  const [config, setConfig] = useState<Configuration | null>(null);
  const [payload, setPayload] = useState<Payload>({});
  const [step, setStep] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [liveQuote, setLiveQuote] = useState<Quote | null>(null);
  const amountMinor = quote?.total_amount_minor ?? null;
  const [options, setOptions] = useState<Payload>({});
  const [reloadToken, setReloadToken] = useState(0);
  const [returnReason, setReturnReason] = useState("");
  useEffect(() => {
    if (!isCheckingSession && !user) router.replace("/login");
  }, [user, isCheckingSession, router]);
  useEffect(() => {
    if (!user) return;
    let active = true;
    void authenticatedRequest<Application>(`/applications/${applicationKey}`, {
      method: "GET",
    })
      .then(async (r) => {
        if (!r.data) return;
        const c = await authRequest<Configuration>(
          `/service-configurations/${r.data.service_configuration_key}`,
          { method: "GET" },
        );
        if (active) {
          setApp(r.data);
          setPayload(r.data.payload ?? {});
          setConfig(c.data ?? null);
          setOptions({
            speed_type: r.data.speed_type,
            delivery_type: r.data.delivery_type,
            applicant_capacity: r.data.applicant_capacity,
            delivery_address: r.data.delivery_address,
            third_party_details: r.data.third_party_details,
          });
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [applicationKey, user, authenticatedRequest, reloadToken]);
  const appStatus = app?.status;
  useEffect(() => {
    if (appStatus !== "returned") return;
    let active = true;
    void authenticatedRequest<Array<{ to_status: string; reason: string | null }>>(`/applications/${applicationKey}/timeline`, { method: "GET" })
      .then((r) => {
        const last = (r.data ?? []).find((entry) => entry.to_status === "returned" && entry.reason);
        if (active) setReturnReason(last?.reason ?? "");
      })
      .catch(() => {
        if (active) setReturnReason("");
      });
    return () => {
      active = false;
    };
  }, [appStatus, applicationKey, authenticatedRequest]);
  const editable = app?.status === "draft" || app?.status === "returned";
  const schemaSteps = (app?.form_schema.steps ?? []).filter(
    (s) => s.enabled !== false,
  );
  const declared = new Set((app?.form_schema.steps ?? []).map((s) => s.slug));
  const steps = [...schemaSteps];
  const fallback = (slug: string, title_fr: string) => ({
    slug,
    title_fr,
    fields: [],
    contributes_to_payload: false,
  });
  const paymentIndex = steps.findIndex((s) => s.slug === "payment");
  const missing: Step[] = [];
  if (config?.allows_third_party)
    missing.push(fallback("beneficiary", t("ex.step.beneficiary")));
  if (!declared.has("speed") && config?.premium_available)
    missing.push(fallback("speed", t("ex.step.speed")));
  if (!declared.has("delivery") && config?.delivery_available)
    missing.push(fallback("delivery", t("ex.step.delivery")));
  steps.splice(paymentIndex < 0 ? steps.length : paymentIndex, 0, ...missing);
  // Une étape payment active clôt le parcours ; sans elle (gratuit, externe) le dépôt se fait directement.
  // Repli : un formulaire payant sans étape payment déclarée garde l'étape de relecture avec paiement.
  const hasPaymentStep =
    steps.some((s) => s.slug === "payment") ||
    (!declared.has("payment") && config?.pricing_type !== "free");
  if (!steps.some((s) => s.slug === "payment"))
    steps.push(fallback("final-review", t("ex.step.payment")));
  const total = steps.length;
  const current = steps[step];
  const onFinalReview = current?.slug === "final-review" || current?.slug === "payment";
  const needsPricing =
    onFinalReview && hasPaymentStep && app?.status === "draft";
  const liveSlug = current?.slug === "speed" || current?.slug === "delivery" ? current.slug : null;
  const liveSpeed = String(options.speed_type ?? "normal");
  const liveDelivery = String(options.delivery_type ?? "pickup");
  const needsLiveQuote = Boolean(liveSlug) && app?.status === "draft" && config?.pricing_type !== "free";
  const configKey = config?.key;
  useEffect(() => {
    if (!needsLiveQuote || !configKey) return;
    let active = true;
    void authRequest<Quote>(`/service-configurations/${configKey}/pricing/quote`, {
      body: { speed_type: liveSpeed, delivery_type: liveDelivery },
    })
      .then((r) => {
        if (active) setLiveQuote(r.data ?? null);
      })
      .catch(() => {
        if (active) setLiveQuote(null);
      });
    return () => {
      active = false;
    };
  }, [needsLiveQuote, configKey, liveSpeed, liveDelivery]);
  useEffect(() => {
    if (!needsPricing || quote !== null) return;
    let active = true;
    void authenticatedRequest<Quote>(
      `/applications/${applicationKey}/pricing`,
      { method: "GET" },
    )
      .then((r) => {
        if (!active || !r.data) return;
        setQuote(r.data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [needsPricing, quote, applicationKey, authenticatedRequest]);
  const paymentDue = hasPaymentStep && amountMinor !== null && amountMinor > 0;
  const canSubmit =
    app?.status !== "draft" ||
    !hasPaymentStep ||
    amountMinor === 0;
  const shownQuote = onFinalReview ? quote : liveQuote;
  async function save() {
    // Toute sauvegarde peut modifier le tarif : le montant mémorisé est recalculé à l'étape finale.
    setQuote(null);
    await authenticatedRequest(`/applications/${applicationKey}/payload`, {
      method: "PUT",
      body: { payload },
    });
    if (
      app?.status === "draft" &&
      ["beneficiary", "delivery", "speed"].includes(current.slug)
    )
      await authenticatedRequest(`/applications/${applicationKey}/options`, {
        method: "PUT",
        body:
          current.slug === "speed"
            ? { speed_type: options.speed_type }
            : current.slug === "delivery"
              ? {
                  delivery_type: options.delivery_type,
                  delivery_address: options.delivery_address,
                }
              : {
                  applicant_capacity: options.applicant_capacity,
                  third_party_details: options.third_party_details,
                },
      });
  }
  async function action(kind: "save" | "next" | "submit") {
    setPending(true);
    setError("");
    setNotice("");
    try {
      if (kind === "next" && current?.contributes_to_payload !== false) {
        const missing = current?.fields.find(
          (f) =>
            visible(f.conditional, payload) &&
            f.validation?.isRequired &&
            (f.type === "file"
              ? !app?.documents.some((d) => d.field_key === f.field_key)
              : payload[f.field_key] == null ||
                payload[f.field_key] === "" ||
                (Array.isArray(payload[f.field_key]) &&
                  !(payload[f.field_key] as unknown[]).length)),
        );
        if (missing)
          throw new Error(
            t("journey.missingField", { field: localized(missing, "label", locale) ?? missing.field_key }),
          );
      }
      if (kind === "next" && !editable) {
        setStep((s) => s + 1);
        return;
      }
      await save();
      if (kind === "next") setStep((s) => s + 1);
      else if (kind === "submit") {
        const r = await authenticatedRequest<Application>(
          `/applications/${applicationKey}/submit`,
          { body: {} },
        );
        if (r.data) setApp(r.data);
        setNotice(t("ex.notice.submitted"));
      } else setNotice(t("ex.notice.draftSaved"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("ex.error.actionFailed"));
    } finally {
      setPending(false);
    }
  }
  function handleCancelled() {
    setQuote(null);
    setNotice(t("ex.notice.paymentCancelled"));
    setReloadToken((n) => n + 1);
  }
  async function calculatePrice() {
    setPending(true);
    setError("");
    try {
      await save();
      const r = await authenticatedRequest<Quote>(`/applications/${applicationKey}/pricing`, { method: "GET" });
      if (r.data) setQuote(r.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("ex.error.quoteUnavailable"));
    } finally {
      setPending(false);
    }
  }
  async function upload(field: string, file: File) {
    setPending(true);
    setError("");
    try {
      await save();
      const data = new FormData();
      data.append("field_key", field);
      data.append("file", file);
      const r = await authenticatedRequest<{ key: string; field_key: string }>(
        `/applications/${applicationKey}/documents`,
        { body: data },
      );
      if (r.data)
        setApp((a) =>
          a
            ? {
                ...a,
                documents: [
                  ...a.documents.filter((d) => d.field_key !== field),
                  r.data!,
                ],
              }
            : a,
        );
      setNotice(t("ex.notice.documentSaved"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("ex.error.uploadFailed"));
    } finally {
      setPending(false);
    }
  }
  async function deleteDocument(documentKey: string) {
    setPending(true);
    setError("");
    try {
      await authenticatedRequest(`/applications/${applicationKey}/documents/${documentKey}`, { method: "DELETE" });
      if (preview.activeKey === documentKey) preview.close();
      setApp((a) => (a ? { ...a, documents: a.documents.filter((d) => d.key !== documentKey) } : a));
      setNotice(t("ex.form.documentDeleted"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("ex.form.documentDeleteFailed"));
    } finally {
      setPending(false);
    }
  }
  function renderField(
    field: Field,
    values: Payload,
    setValues: (v: Payload) => void,
    defaultSpan = 12,
  ) {
    // Les étapes d'options (vitesse, livraison, paiement) lisent leurs conditions dans les options, pas dans le payload.
    const context = current?.contributes_to_payload === false ? { ...payload, ...options } : payload;
    if (!visible(field.conditional, context)) return null;
    const key = field.field_key,
      label = localized(field, "label", locale) ?? field.label ?? key;
    const value = values[key];
    const required =
      field.validation?.isRequired ?? field.laravel_rules?.includes("required");
    const cell = spanClass(field.column_span ?? defaultSpan);
    const asterisk = required ? <span className="ml-1 text-red-500">*</span> : null;
    const helpText = localized(field, "help_text", locale) ?? localized(field, "description", locale);
    const help = helpText ? <p className="mt-1 text-sm text-muted-foreground">{helpText}</p> : null;
    if (field.type === "display" && field.source?.startsWith("fee.")) {
      const amount = feeSourceAmount(field.source, shownQuote);
      return amount === null || !shownQuote ? null : (
        <div key={key} className={cell}>
          <div className="bg-theme-soft flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3 text-sm font-medium text-gray-700">
            <span>{label}</span>
            <span className="tabular-nums">{formatMoney(amount, shownQuote.currency)}</span>
          </div>
        </div>
      );
    }
    if (field.type === "display")
      return (
        <div key={key} className={cell}>
          <div className="bg-theme-soft rounded-xl border border-gray-200 px-4 py-3 text-sm font-medium text-gray-700">
            {label}
          </div>
        </div>
      );
    if (field.type === "embassy_payment_link") {
      const embassy = app?.embassy_payment ?? app?.external_payment ?? config?.embassy_payment ?? null;
      const links = app?.external_payment_links ?? config?.external_payment_links ?? embassy?.links ?? [];
      return links.length ? (
        <div key={key} className={`${cell} space-y-3`}>
          {links.map((link, index) => (
            <div key={`${link.url}-${index}`} className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium text-gray-700">{locale === "en" ? link.label_en : link.label_fr}</span>
              <a
                className="btn-theme inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition"
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                {locale === "en" ? link.label_en : link.label_fr}
                <span className="font-normal">({new URL(link.url).hostname})</span>
              </a>
            </div>
          ))}
        </div>
      ) : null;
    }
    if (field.type === "repeater") {
      const rows = Array.isArray(value) ? (value as Payload[]) : [];
      return (
        <fieldset key={key} className={`${cell} space-y-4 rounded-xl border-2 border-gray-200 p-4`}>
          <legend className="px-2 text-sm font-semibold text-gray-700">{label}</legend>
          {rows.map((row, i) => (
            <div key={i} className="space-y-3 rounded-xl bg-gray-50 p-4">
              <div className="grid grid-cols-12 gap-4">
                {field.sub_fields?.map((f) =>
                  renderField(f, row, (v) =>
                    setValues({
                      ...values,
                      [key]: rows.map((r, j) => (j === i ? v : r)),
                    }),
                  ),
                )}
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-sm text-red-600 hover:underline"
                onClick={() =>
                  setValues({
                    ...values,
                    [key]: rows.filter((_, j) => j !== i),
                  })
                }
              >
                <Trash2 className="size-4" aria-hidden="true" />
                {t("ex.form.remove")}
              </button>
            </div>
          ))}
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-lg border-2 border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            onClick={() => setValues({ ...values, [key]: [...rows, {}] })}
          >
            <Plus className="size-4" aria-hidden="true" />
            {t("ex.form.addRow")}
          </button>
        </fieldset>
      );
    }
    if (field.type === "checkbox")
      return (
        <div key={key} className={cell}>
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              disabled={!editable}
              checked={Boolean(value)}
              onChange={(e) => setValues({ ...values, [key]: e.target.checked })}
              className="radio-theme size-4 rounded"
            />
            <span className="font-medium text-gray-700">
              {label}
              {asterisk}
            </span>
          </label>
          {help}
        </div>
      );
    if (field.type === "radio" && field.options?.length)
      return (
        <div key={key} className={cell}>
          <p className="field-label">
            {label}
            {asterisk}
          </p>
          <OptionCards
            name={key}
            disabled={!editable}
            value={String(value ?? "")}
            onChange={(v) => setValues({ ...values, [key]: v })}
            options={field.options.map((o) => ({
              value: o.value,
              label: localized(o, "label", locale) ?? o.label ?? o.value,
            }))}
          />
          {help}
        </div>
      );
    return (
      <div key={key} className={cell}>
        <label htmlFor={`f-${key}`} className="field-label">
          {label}
          {asterisk}
        </label>
        {field.type === "file" ? (
          <>
            <input
              id={`f-${key}`}
              disabled={pending || !editable}
              type="file"
              accept="application/pdf,image/png,image/jpeg"
              className="w-full cursor-pointer text-sm text-muted-foreground transition-all file:mr-4 file:rounded-lg file:border-0 file:bg-gray-100 file:px-4 file:py-2.5 file:text-sm file:font-medium file:text-gray-700 hover:file:bg-gray-200"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (PHOTO_KEY_RE.test(key) && f.type.startsWith("image/")) setCropTarget({ field: key, file: f });
                else void upload(key, f);
                e.target.value = "";
              }}
            />
            {app?.documents?.filter((d) => d.field_key === key).map((d) => (
              <div key={d.key}>
              <div data-testid="document-saved" className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
                <CheckCircle2 className="size-5 shrink-0 text-green-600" aria-hidden="true" />
                <span className="min-w-32 flex-1 text-sm font-semibold text-green-800">{t("ex.form.documentSaved")}</span>
                <button
                  type="button"
                  aria-expanded={preview.activeKey === d.key}
                  onClick={() => (preview.activeKey === d.key ? preview.close() : void preview.show({ key: d.key, mime_type: d.mime_type ?? "" }))}
                  className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-blue-700 hover:underline"
                >
                  <Eye className="size-4" aria-hidden="true" />
                  {t("ex.form.view")}
                </button>
                {editable ? (
                  <button type="button" disabled={pending} onClick={() => void deleteDocument(d.key)} className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-red-700 hover:underline disabled:opacity-50">
                    <Trash2 className="size-4" aria-hidden="true" />
                    {t("ex.form.remove")}
                  </button>
                ) : null}
              </div>
              {preview.activeKey === d.key ? <DocumentPreviewPanel title={label} fileName={`${label}.${extensionFor(d.mime_type ?? "")}`} preview={preview} /> : null}
              </div>
            ))}
            <p className="mt-1 text-sm text-muted-foreground">
              PDF, PNG, JPEG
              {PHOTO_KEY_RE.test(key) ? <span className="text-theme-icon"> · {t("ex.photo.required")}</span> : null}
            </p>
          </>
        ) : (field.type === "select") && field.options?.length ? (
          <select
            id={`f-${key}`}
            disabled={!editable}
            className="field-input cursor-pointer"
            value={String(value ?? "")}
            onChange={(e) => setValues({ ...values, [key]: e.target.value })}
          >
            <option value="">{t("ex.form.selectOption")}</option>
            {field.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {localized(o, "label", locale) ?? o.label ?? o.value}
              </option>
            ))}
          </select>
        ) : field.type === "textarea" ? (
          <textarea
            id={`f-${key}`}
            placeholder={label}
            disabled={!editable}
            rows={4}
            className="field-input resize-y"
            value={String(value ?? "")}
            onChange={(e) => setValues({ ...values, [key]: e.target.value })}
          />
        ) : field.type === "date" ? (
          <DateField
            id={`f-${key}`}
            disabled={!editable}
            value={String(value ?? "")}
            onChange={(iso) => setValues({ ...values, [key]: iso })}
          />
        ) : (
          <input
            id={`f-${key}`}
            placeholder={label}
            disabled={!editable}
            className="field-input"
            type={
              ["email", "number"].includes(field.type)
                ? field.type
                : field.type === "phone"
                  ? "tel"
                  : field.type === "time"
                    ? "time"
                    : "text"
            }
            value={String(value ?? "")}
            onChange={(e) =>
              setValues({
                ...values,
                [key]:
                  field.type === "number" && e.target.value !== ""
                    ? Number(e.target.value)
                    : e.target.value,
              })
            }
          />
        )}
        {field.type === "file" ? null : help}
      </div>
    );
  }
  const stepTitle = (s: Step) => localized(s, "title", locale) ?? s.slug;
  const title =
    (config && configurationLabel(config, locale)) || t("ex.application.defaultTitle");
  const lastStep = step >= total - 1;
  const deliveryField = current?.fields.find((field) => field.field_key === "delivery_type");
  const deliveryOption = deliveryField?.options?.find((option) => option.value === "delivery");
  const showDeliveryOption = deliveryField ? Boolean(deliveryOption) : Boolean((app?.delivery_available ?? config?.delivery_available) || (app?.delivery_coming_soon ?? config?.delivery_coming_soon));
  const deliveryComingSoon = showDeliveryOption && Boolean(deliveryOption?.coming_soon ?? app?.delivery_coming_soon ?? config?.delivery_coming_soon);
  const showPayButton = editable && lastStep && !canSubmit && paymentDue && Boolean(config?.payment_enabled);
  const builtIn = ["speed", "delivery", "beneficiary", "payment", "final-review"].includes(current?.slug ?? "");
  return (
    <JourneyShell bare title={title}>
      <div className="mx-auto max-w-5xl">
        <Link href="/dashboard/services" className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-theme-link hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t("ex.common.back")}
        </Link>
        {error ? (
          <p role="alert" className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <CircleAlert className="size-5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="mb-5 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
            {notice}
          </p>
        ) : null}
        {!app ? (
          <p role="status" className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin text-theme-icon" aria-hidden="true" />
            {t("ex.common.loading")}
          </p>
        ) : (
          <div className="rounded-lg border border-border bg-white p-5 sm:p-8">
            <div className="mb-8 border-b border-border pb-6">
              <h1 className="text-3xl font-medium tracking-tight text-foreground">{title}</h1>
              <p className="mt-2 text-sm text-gray-600">
                {t("ex.table.reference")} : {app.key.slice(0, 8).toLocaleUpperCase()} · {statusLabel(app.status)}
              </p>
            </div>
            {app.status === "returned" ? (
              <section role="status" className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900">
                <h2 className="font-semibold">{t("ex.returned.title")}</h2>
                <p className="mt-1 text-sm">{t("ex.returned.body")}</p>
                {returnReason ? (
                  <p className="mt-3 whitespace-pre-line rounded-md bg-white/70 px-3 py-2 text-sm">
                    <strong className="font-semibold">{t("ex.returned.reason")}</strong> {returnReason}
                  </p>
                ) : null}
              </section>
            ) : null}
            {app.status === "awaiting_payment" ? (
              <div className="mb-6 space-y-3">
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 font-semibold text-amber-800">
                  {t("ex.payment.pendingTitle")} - {t("ex.payment.pendingBody")}
                </p>
                <ApplicationPayment
                  resume
                  applicationKey={applicationKey}
                  beforePayment={async () => undefined}
                  onCancelled={handleCancelled}
                  onPaid={() => router.push("/dashboard/applications")}
                />
              </div>
            ) : null}

            <ol className="journey-progress" aria-label={t("journey.steps")}>
              {steps.map((s, i) => (
                <li key={s.slug} aria-current={step === i ? "step" : undefined} data-complete={i < step}>
                  <span className="journey-step-number" aria-hidden="true">{i < step ? <Check className="size-4" /> : i + 1}</span>
                  <span>{stepTitle(s)}</span>
                </li>
              ))}
            </ol>

            <h2 className="mb-5 flex items-center gap-3 text-xl font-medium text-foreground">
              {(() => {
                const Icon = stepIcon(current);
                return <Icon className="text-theme-icon size-6" aria-hidden="true" />;
              })()}
              {stepTitle(current)}
            </h2>

            <div className="grid grid-cols-12 gap-4">
              {!builtIn ? (
                [...(current?.fields ?? [])]
                  .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
                  .map((f) =>
                    renderField(
                      f,
                      current?.contributes_to_payload === false ? options : payload,
                      current?.contributes_to_payload === false ? setOptions : setPayload,
                    ),
                  )
              ) : ["speed", "delivery", "beneficiary"].includes(current?.slug) ? (
                <>
                  {current.slug === "beneficiary" && config?.allows_third_party ? (
                    <div className="col-span-12">
                      <p className="field-label">{t("ex.capacity.label")}</p>
                      <OptionCards
                        name="applicant_capacity"
                        disabled={!editable}
                        value={String(options.applicant_capacity ?? "self")}
                        onChange={(v) => setOptions({ ...options, applicant_capacity: v })}
                        options={[
                          { value: "self", label: t("ex.capacity.self") },
                          { value: "third_party", label: t("ex.capacity.third") },
                        ]}
                      />
                    </div>
                  ) : null}
                  {current.slug === "beneficiary" && options.applicant_capacity === "third_party" ? (
                    <>
                      {["beneficiary_first_names", "beneficiary_family_name", "beneficiary_date_of_birth", "relationship"].map((k, i) =>
                        renderField(
                          {
                            field_key: k,
                            type: i === 2 ? "date" : "text",
                            label_fr: t(["journey.beneficiary.firstNames", "journey.beneficiary.familyName", "journey.beneficiary.birthDate", "journey.beneficiary.relationship"][i] as MessageKey),
                          },
                          (options.third_party_details as Payload) ?? {},
                          (v) => setOptions({ ...options, third_party_details: v }),
                          6,
                        ),
                      )}
                      {renderField(
                        { field_key: "representation_proof", type: "file", label_fr: t("journey.beneficiary.proof") },
                        payload,
                        setPayload,
                      )}
                    </>
                  ) : null}
                  {current.slug === "speed" ? (
                    <div className="col-span-12">
                      <p className="field-label">{t("ex.speed.label")}</p>
                      <OptionCards
                        name="speed_type"
                        disabled={!editable}
                        value={String(options.speed_type ?? "normal")}
                        onChange={(v) => setOptions({ ...options, speed_type: v })}
                        options={[
                          { value: "normal", label: t("ex.speed.normal"), badge: t("ex.speed.normalBadge"), help: t("ex.speed.normalHelp"), icon: Clock },
                          ...(config?.premium_available
                            ? [{ value: "premium", label: t("ex.speed.premium"), badge: t("ex.speed.premiumBadge"), help: t("ex.speed.premiumHelp"), icon: Zap }]
                            : []),
                        ]}
                      />
                    </div>
                  ) : null}
                  {current.slug === "delivery" ? (
                    <div className="col-span-12">
                      <p className="field-label">{t("ex.delivery.label")}</p>
                      <OptionCards
                        name="delivery_type"
                        disabled={!editable}
                        value={String(options.delivery_type ?? "")}
                        onChange={(v) => setOptions({ ...options, delivery_type: v })}
                        options={[
                          ...(config?.pickup_available
                            ? [{ value: "pickup", label: t("ex.delivery.pickup"), help: pickupHelp(current, locale) ?? t("ex.delivery.pickupHelp"), icon: Building2 }]
                            : []),
                          ...(deliveryComingSoon
                            ? [{ value: "delivery", label: t("ex.delivery.delivery"), help: t("ex.delivery.comingSoon"), icon: Truck, disabled: true }]
                            : showDeliveryOption
                              ? [{ value: "delivery", label: t("ex.delivery.delivery"), help: t("ex.delivery.deliveryHelp"), icon: Truck, disabled: deliveryOption?.disabled }]
                              : []),
                        ]}
                      />
                    </div>
                  ) : null}
                  {current.slug === "speed" || current.slug === "delivery" ? <FeeSummary quote={liveQuote} /> : null}
                  {current.slug === "delivery" && options.delivery_type === "delivery"
                    ? ["recipient_name", "street_address", "city", "postal_code", "country"].map((k, i) =>
                        renderField(
                          {
                            field_key: k,
                            type: "text",
                            label_fr: [t("ex.delivery.recipient"), t("ex.delivery.street"), t("ex.delivery.city"), t("ex.delivery.postalCode"), t("ex.delivery.country")][i],
                          },
                          (options.delivery_address as Payload) ?? {},
                          (v) => setOptions({ ...options, delivery_address: v }),
                          i === 0 || i === 1 ? 12 : 6,
                        ),
                      )
                    : null}
                </>
              ) : (
                <div className="col-span-12 space-y-4">
                  {app.status === "draft" && hasPaymentStep ? (
                    <div className="space-y-3">
                      <AsyncButton type="button" variant="secondary" pending={pending} onClick={() => void calculatePrice()}>
                        {t("ex.fee.calculate")}
                      </AsyncButton>
                      <div className="grid grid-cols-12 gap-4">
                        <FeeSummary quote={quote} />
                      </div>
                    </div>
                  ) : null}
                  <p className="text-sm text-muted-foreground">
                    {t("journey.reviewHint")}
                  </p>
                  {app.external_payment?.links?.map((link, index) => (
                    <a key={`${link.url}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-theme-border bg-theme-soft p-4">
                      <CreditCard className="text-theme-icon size-6 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-semibold text-gray-800">
                        {locale === "en" ? link.label_en : link.label_fr} ({new URL(link.url).hostname})
                        <span className="block text-xs font-normal text-muted-foreground">{t("ex.payment.externalHelp")}</span>
                      </span>
                    </a>
                  ))}
                  {paymentDue && !config?.payment_enabled ? (
                    <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                      {t("journey.paymentUnavailable")}
                    </p>
                  ) : null}
                  {!editable ? (
                    <p className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                      {t("journey.followed")}
                    </p>
                  ) : null}
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-col gap-4 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                disabled={pending || step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-6 py-3 font-medium text-gray-800 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t("ex.form.previous")}
              </button>

              <div className="flex flex-col items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {t("ex.form.step")} {step + 1} {t("ex.form.of")} {total}
                </span>
                {editable ? (
                  <>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => void action("save")}
                      className="inline-flex items-center gap-2 rounded-lg border-2 border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
                      {t("ex.form.saveDraft")}
                    </button>
                    <span className="text-center text-xs text-muted-foreground">{t("ex.form.draftPurgeNotice")}</span>
                  </>
                ) : null}
              </div>

              {!lastStep ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void action("next")}
                  className="btn-theme inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t("ex.form.next")}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              ) : editable && canSubmit ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void action("submit")}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-500 px-6 py-3 font-medium text-white transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
                  {t("ex.form.submit")}
                </button>
              ) : showPayButton ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setPaymentOpen(true)}
                  className="btn-theme inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-medium text-white transition disabled:opacity-50"
                >
                  <CreditCard className="size-4" aria-hidden="true" />
                  {t("ex.form.payOnline")}
                </button>
              ) : (
                <span aria-hidden="true" className="hidden sm:block sm:w-32" />
              )}
            </div>
          </div>
        )}

        {cropTarget ? (
          <PhotoCropperModal
            file={cropTarget.file}
            onClose={() => setCropTarget(null)}
            onCropped={(cropped) => {
              const field = cropTarget.field;
              setCropTarget(null);
              void upload(field, cropped);
            }}
          />
        ) : null}
        {paymentOpen && app && editable ? (
          <Modal label={t("ex.payment.title")} onClose={() => setPaymentOpen(false)}>
            <div>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{t("ex.payment.title")}</h3>
                  <p className="text-sm text-muted-foreground">{t("ex.payment.description")}</p>
                </div>
                <button type="button" aria-label={t("common.close")} onClick={() => setPaymentOpen(false)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-gray-100">
                  <X className="size-5" />
                </button>
              </div>
              <ApplicationPayment
                applicationKey={applicationKey}
                beforePayment={save}
                onCancelled={() => {
                  setPaymentOpen(false);
                  handleCancelled();
                }}
                onPaid={() => {
                  setPaymentOpen(false);
                  setNotice(t("ex.notice.paymentConfirmed"));
                  router.push("/dashboard/applications");
                }}
              />
            </div>
          </Modal>
        ) : null}
      </div>
      {app && !editable && app.status !== "awaiting_payment" ? (
        <ApplicationTracking applicationKey={applicationKey} />
      ) : null}
    </JourneyShell>
  );
}

const spanClasses: Record<number, string> = {
  1: "col-span-12 md:col-span-1",
  2: "col-span-12 md:col-span-2",
  3: "col-span-12 md:col-span-3",
  4: "col-span-12 md:col-span-4",
  5: "col-span-12 md:col-span-5",
  6: "col-span-12 md:col-span-6",
  7: "col-span-12 md:col-span-7",
  8: "col-span-12 md:col-span-8",
  9: "col-span-12 md:col-span-9",
  10: "col-span-12 md:col-span-10",
  11: "col-span-12 md:col-span-11",
  12: "col-span-12",
};

function spanClass(span: number): string {
  return spanClasses[span] ?? "col-span-12";
}

const stepIcons: Record<string, LucideIcon> = {
  documents: Upload,
  upload: Upload,
  speed: Zap,
  delivery: Truck,
  payment: CreditCard,
  beneficiary: User,
  "final-review": CreditCard,
};

function stepIcon(step: Step | undefined): LucideIcon {
  if (!step) return FileText;
  return stepIcons[step.icon ?? ""] ?? stepIcons[step.slug] ?? FileText;
}

type OptionCard = { value: string; label: string; badge?: string; help?: string; icon?: LucideIcon; disabled?: boolean };

/** Cartes de choix façon Express54 : icône, libellé, pastille et aide, bordure du thème quand sélectionnée. */
function OptionCards({
  name,
  value,
  options,
  onChange,
  disabled,
}: {
  name: string;
  value: string;
  options: OptionCard[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`mt-1 grid gap-3 ${options.length > 1 ? "sm:grid-cols-2" : ""}`}>
      {options.map((option) => {
        const Icon = option.icon;
        const selected = value === option.value;
        return (
          <label
            key={option.value}
            className={`relative flex items-start gap-3 rounded-xl border-2 p-4 transition-colors ${option.disabled ? "cursor-not-allowed border-gray-200 bg-gray-50 opacity-70" : selected ? "cursor-pointer border-theme-focus bg-theme-soft" : "cursor-pointer border-gray-200 hover:border-gray-300"}`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              disabled={disabled || option.disabled}
              onChange={() => onChange(option.value)}
              className="radio-theme mt-0.5 size-4 shrink-0"
            />
            {Icon ? <Icon className="text-theme-icon size-5 shrink-0" aria-hidden="true" /> : null}
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="font-medium text-gray-800">{option.label}</span>
                {option.badge ? (
                  <span className="bg-theme-tint text-theme-icon rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">{option.badge}</span>
                ) : null}
              </span>
              {option.help ? <span className="mt-0.5 block text-sm text-muted-foreground">{option.help}</span> : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}
