"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton } from "@/components/auth/auth-form";
import { Button } from "@/components/ui/button";
import { authRequest } from "@/lib/auth-api";
import { ApplicationTracking } from "./application-tracking";
import { ApplicationPayment } from "./application-payment";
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
  validation?: { isRequired?: boolean };
  field_key: string;
  type: string;
  label_fr?: string;
  label?: string;
  description_fr?: string;
  laravel_rules?: string[];
  conditional?: Condition;
  options?: Array<{ value: string; label_fr?: string; label?: string }>;
  sub_fields?: Field[];
};
type Step = {
  title_fr?: string;
  slug: string;
  enabled?: boolean;
  contributes_to_payload?: boolean;
  fields: Field[];
};
type Application = {
  key: string;
  status: string;
  payload: Payload;
  form_schema: { steps: Step[] };
  service_configuration_key: string;
  documents: Array<{ key: string; field_key: string }>;
  external_payment?: { url: string; provider: string };
  speed_type: string;
  delivery_type: string;
  applicant_capacity: string;
  delivery_address?: Payload;
  third_party_details?: Payload;
};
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
const statusLabels: Record<string, string> = {
  draft: "Brouillon",
  awaiting_payment: "Paiement en attente",
  submitted: "Déposé",
  in_review: "En instruction",
  returned: "Corrections demandées",
  approved: "Approuvé",
  rejected: "Refusé",
  validated: "Validé",
  accepted: "Accepté",
};

export function ApplicationJourney({
  applicationKey,
}: {
  applicationKey: string;
}) {
  const { user, isCheckingSession, authenticatedRequest } = useAuth();
  const router = useRouter();
  const [app, setApp] = useState<Application | null>(null);
  const [config, setConfig] = useState<Configuration | null>(null);
  const [payload, setPayload] = useState<Payload>({});
  const [step, setStep] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [quote, setQuote] = useState("");
  const [amountMinor, setAmountMinor] = useState<number | null>(null);
  const [options, setOptions] = useState<Payload>({});
  const [reloadToken, setReloadToken] = useState(0);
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
    missing.push(fallback("beneficiary", "Bénéficiaire"));
  if (!declared.has("speed") && config?.premium_available)
    missing.push(fallback("speed", "Délai de traitement"));
  if (!declared.has("delivery") && config?.delivery_available)
    missing.push(fallback("delivery", "Remise du document"));
  steps.splice(paymentIndex < 0 ? steps.length : paymentIndex, 0, ...missing);
  steps.push(fallback("final-review", "Vérification et dépôt"));
  const total = steps.length;
  const current = steps[step];
  const onFinalReview = current?.slug === "final-review";
  const needsPricing =
    onFinalReview && app?.status === "draft" && !app.external_payment;
  useEffect(() => {
    if (!needsPricing || amountMinor !== null) return;
    let active = true;
    void authenticatedRequest<{ amount_minor: number; currency: string }>(
      `/applications/${applicationKey}/pricing`,
      { method: "GET" },
    )
      .then((r) => {
        if (!active || !r.data) return;
        setAmountMinor(r.data.amount_minor);
        setQuote(
          new Intl.NumberFormat("fr-FR", {
            style: "currency",
            currency: r.data.currency,
          }).format(r.data.amount_minor / 100),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [needsPricing, amountMinor, applicationKey, authenticatedRequest]);
  const paymentDue = amountMinor !== null && amountMinor > 0;
  const canSubmit =
    app?.status !== "draft" || Boolean(app.external_payment) || amountMinor === 0;
  async function save() {
    // Toute sauvegarde peut modifier le tarif : le montant mémorisé est recalculé à l'étape finale.
    setAmountMinor(null);
    setQuote("");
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
            "Complétez le champ : " + (missing.label_fr ?? missing.field_key),
          );
      }
      await save();
      if (kind === "next") setStep((s) => s + 1);
      else if (kind === "submit") {
        const r = await authenticatedRequest<Application>(
          `/applications/${applicationKey}/submit`,
          { body: {} },
        );
        if (r.data) setApp(r.data);
        setNotice(
          "Votre dossier a été déposé. Retrouvez son suivi dans Mes démarches.",
        );
      } else setNotice("Votre brouillon a été enregistré.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cette action a échoué.");
    } finally {
      setPending(false);
    }
  }
  function handleCancelled() {
    setAmountMinor(null);
    setQuote("");
    setNotice("Paiement annulé. Vous pouvez modifier votre dossier puis régler à nouveau.");
    setReloadToken((n) => n + 1);
  }
  async function calculatePrice() {
    setPending(true);
    setError("");
    try {
      await save();
      const r = await authenticatedRequest<{
        amount_minor: number;
        currency: string;
      }>(`/applications/${applicationKey}/pricing`, { method: "GET" });
      if (r.data) {
        setAmountMinor(r.data.amount_minor);
        setQuote(
          new Intl.NumberFormat("fr-FR", {
            style: "currency",
            currency: r.data.currency,
          }).format(r.data.amount_minor / 100),
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Tarif indisponible");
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
      setNotice("Pièce enregistrée.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible.");
    } finally {
      setPending(false);
    }
  }
  function renderField(
    field: Field,
    values: Payload,
    setValues: (v: Payload) => void,
  ) {
    if (!visible(field.conditional, payload)) return null;
    const key = field.field_key,
      label = field.label_fr ?? field.label ?? key;
    const value = values[key];
    const inputClass = "h-12 w-full rounded-xl border bg-white px-4 text-sm";
    const required =
      field.validation?.isRequired ?? field.laravel_rules?.includes("required");
    if (field.type === "display")
      return (
        <p key={key} className="rounded-xl bg-[#eef5ed] p-4 text-sm">
          {label}
        </p>
      );
    if (field.type === "embassy_payment_link")
      return app?.external_payment ? (
        <a
          key={key}
          className="block font-semibold text-primary underline"
          href={app.external_payment.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {label} ↗
        </a>
      ) : null;
    if (field.type === "repeater") {
      const rows = Array.isArray(value) ? (value as Payload[]) : [];
      return (
        <fieldset key={key} className="space-y-4 rounded-xl border p-4">
          <legend className="font-semibold">{label}</legend>
          {rows.map((row, i) => (
            <div key={i} className="space-y-3 rounded-xl bg-[#f7f9f4] p-4">
              {field.sub_fields?.map((f) =>
                renderField(f, row, (v) =>
                  setValues({
                    ...values,
                    [key]: rows.map((r, j) => (j === i ? v : r)),
                  }),
                ),
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setValues({
                    ...values,
                    [key]: rows.filter((_, j) => j !== i),
                  })
                }
              >
                Retirer
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() => setValues({ ...values, [key]: [...rows, {}] })}
          >
            Ajouter
          </Button>
        </fieldset>
      );
    }
    return (
      <label key={key} className="block space-y-2 text-sm font-semibold">
        <span>
          {label}
          {required ? " *" : ""}
        </span>
        {field.description_fr ? (
          <span className="block text-xs font-normal text-[#7d897f]">
            {field.description_fr}
          </span>
        ) : null}
        {field.type === "file" ? (
          <>
            <input
              disabled={pending || !editable}
              type="file"
              accept="application/pdf,image/png,image/jpeg"
              className="block w-full rounded-xl border bg-white p-3 font-normal"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(key, f);
              }}
            />
            {app?.documents?.some((d) => d.field_key === key) ? (
              <span className="block text-xs text-green-700">
                ✓ Pièce enregistrée
              </span>
            ) : null}
          </>
        ) : field.type === "checkbox" ? (
          <input
            type="checkbox"
            disabled={!editable}
            checked={Boolean(value)}
            onChange={(e) => setValues({ ...values, [key]: e.target.checked })}
            className="size-5 accent-[#087a43]"
          />
        ) : (field.type === "select" || field.type === "radio") &&
          field.options?.length ? (
          <select
            disabled={!editable}
            className={inputClass}
            value={String(value ?? "")}
            onChange={(e) => setValues({ ...values, [key]: e.target.value })}
          >
            <option value="">Sélectionner</option>
            {field.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label_fr ?? o.label ?? o.value}
              </option>
            ))}
          </select>
        ) : field.type === "textarea" ? (
          <textarea
            disabled={!editable}
            className="min-h-28 w-full rounded-xl border bg-white p-4"
            value={String(value ?? "")}
            onChange={(e) => setValues({ ...values, [key]: e.target.value })}
          />
        ) : (
          <input
            disabled={!editable}
            className={inputClass}
            type={
              ["date", "email", "number"].includes(field.type)
                ? field.type
                : field.type === "phone"
                  ? "tel"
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
      </label>
    );
  }
  return (
    <JourneyShell title="Votre dossier consulaire">
      {error ? (
        <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-red-800">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p
          role="status"
          className="mb-5 rounded-xl bg-green-50 p-4 text-green-800"
        >
          {notice}
        </p>
      ) : null}
      {!app ? (
        <p role="status">Chargement du dossier…</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <aside className="space-y-2">
            <p className="mb-4 break-all text-xs text-[#82917f]">
              Référence : {app.key}
            </p>
            {steps
              .map((s) => s.title_fr ?? s.slug)
              .map((label, i) => (
                <button
                  key={i}
                  aria-current={step === i ? "step" : undefined}
                  disabled={pending || (editable && i > step)}
                  onClick={() => setStep(i)}
                  className={`block w-full rounded-xl p-3 text-left text-sm ${step === i ? "bg-[#087a43] text-white" : "bg-white"}`}
                >
                  {i + 1}. {label}
                </button>
              ))}
          </aside>
          <section className="rounded-2xl border bg-white p-6 sm:p-8">
            {app.status === "awaiting_payment" ? (
              <div className="mb-6 space-y-3">
                <p className="rounded-xl bg-[#fff8eb] p-4 font-semibold text-[#975d20]">
                  Paiement en attente — votre dossier sera déposé dès la confirmation du règlement.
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
            <p className="mb-6 text-xs uppercase tracking-wide text-[#82917f]">
              {statusLabels[app.status] ?? app.status} · Étape {step + 1} sur {total}
            </p>
            <div className="space-y-5">
              {![
                "speed",
                "delivery",
                "beneficiary",
                "payment",
                "final-review",
              ].includes(current?.slug) ? (
                [...(current?.fields ?? [])]
                  .sort(
                    (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
                  )
                  .map((f) =>
                    renderField(
                      f,
                      current?.contributes_to_payload === false
                        ? options
                        : payload,
                      current?.contributes_to_payload === false
                        ? setOptions
                        : setPayload,
                    ),
                  )
              ) : ["speed", "delivery", "beneficiary"].includes(
                  current?.slug,
                ) ? (
                <>
                  <h2 className="text-xl font-semibold">{current.title_fr}</h2>
                  {current.slug === "beneficiary" &&
                  config?.allows_third_party ? (
                    <label className="block">
                      Bénéficiaire
                      <select
                        disabled={!editable}
                        className="mt-2 h-12 w-full rounded-xl border px-3"
                        value={String(options.applicant_capacity ?? "self")}
                        onChange={(e) =>
                          setOptions({
                            ...options,
                            applicant_capacity: e.target.value,
                          })
                        }
                      >
                        <option value="self">Moi-même</option>
                        <option value="third_party">Un tiers</option>
                      </select>
                    </label>
                  ) : null}
                  {current.slug === "beneficiary" &&
                  options.applicant_capacity === "third_party" ? (
                    <>
                      {[
                        "beneficiary_first_names",
                        "beneficiary_family_name",
                        "beneficiary_date_of_birth",
                        "relationship",
                      ].map((k, i) =>
                        renderField(
                          {
                            field_key: k,
                            type: i === 2 ? "date" : "text",
                            label_fr: [
                              "Prénoms du bénéficiaire",
                              "Nom du bénéficiaire",
                              "Date de naissance",
                              "Lien de représentation",
                            ][i],
                          },
                          (options.third_party_details as Payload) ?? {},
                          (v) =>
                            setOptions({ ...options, third_party_details: v }),
                        ),
                      )}
                      {renderField(
                        {
                          field_key: "representation_proof",
                          type: "file",
                          label_fr: "Justificatif de représentation",
                        },
                        payload,
                        setPayload,
                      )}
                    </>
                  ) : null}
                  {current.slug === "speed" ? (
                    <label className="block">
                      Délai
                      <select
                        disabled={!editable}
                        className="mt-2 h-12 w-full rounded-xl border px-3"
                        value={String(options.speed_type)}
                        onChange={(e) =>
                          setOptions({ ...options, speed_type: e.target.value })
                        }
                      >
                        <option value="normal">Normal</option>
                        {config?.premium_available ? (
                          <option value="premium">Express</option>
                        ) : null}
                      </select>
                    </label>
                  ) : null}
                  {current.slug === "delivery" ? (
                    <label className="block">
                      Remise du document
                      <select
                        disabled={!editable}
                        className="mt-2 h-12 w-full rounded-xl border px-3"
                        value={String(options.delivery_type)}
                        onChange={(e) =>
                          setOptions({
                            ...options,
                            delivery_type: e.target.value,
                          })
                        }
                      >
                        {config?.pickup_available ? (
                          <option value="pickup">Retrait au consulat</option>
                        ) : null}
                        {config?.delivery_available ? (
                          <option value="delivery">Livraison postale</option>
                        ) : null}
                      </select>
                    </label>
                  ) : null}
                  {current.slug === "delivery" &&
                  options.delivery_type === "delivery"
                    ? [
                        "recipient_name",
                        "street_address",
                        "city",
                        "postal_code",
                        "country",
                      ].map((k, i) =>
                        renderField(
                          {
                            field_key: k,
                            type: "text",
                            label_fr: [
                              "Destinataire",
                              "Adresse",
                              "Ville",
                              "Code postal",
                              "Pays",
                            ][i],
                          },
                          (options.delivery_address as Payload) ?? {},
                          (v) =>
                            setOptions({ ...options, delivery_address: v }),
                        ),
                      )
                    : null}
                </>
              ) : (
                <>
                  <h2 className="text-xl font-semibold">{current.title_fr}</h2>
                  {app.status === "draft" && !app.external_payment ? (
                    <>
                      <AsyncButton
                        type="button"
                        variant="secondary"
                        pending={pending}
                        onClick={() => void calculatePrice()}
                      >
                        Calculer les frais
                      </AsyncButton>
                      {quote ? (
                        <p className="rounded-xl bg-[#eef5ed] p-4 font-semibold">
                          Total de votre demande : {quote}
                        </p>
                      ) : null}
                    </>
                  ) : null}
                  <p className="text-sm text-[#718074]">
                    Relisez les informations et vérifiez les justificatifs dans
                    chaque étape. Le consulat contrôlera votre dossier après son
                    dépôt.
                  </p>
                  {app.external_payment ? (
                    <a
                      href={app.external_payment.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl border bg-[#fff8eb] p-4 font-semibold text-[#975d20]"
                    >
                      Payer auprès de {app.external_payment.provider} ↗ —
                      ajoutez ensuite votre reçu dans les justificatifs.
                    </a>
                  ) : null}
                  {editable &&
                  config?.payment_enabled &&
                  !app.external_payment &&
                  app.status === "draft" &&
                  amountMinor !== 0 ? (
                    <ApplicationPayment
                      applicationKey={applicationKey}
                      beforePayment={save}
                      onCancelled={handleCancelled}
                      onPaid={() => {
                        setNotice(
                          "Paiement confirmé. Votre dossier est en suivi.",
                        );
                        router.push("/dashboard/applications");
                      }}
                    />
                  ) : null}
                  {paymentDue && !config?.payment_enabled && !app.external_payment ? (
                    <p role="alert" className="rounded-xl bg-[#fff8eb] p-4 text-sm text-[#975d20]">
                      Le paiement en ligne n’est pas disponible pour cette prestation. Contactez le consulat.
                    </p>
                  ) : null}
                  {editable && current.slug === "final-review" && canSubmit ? (
                    <AsyncButton
                      pending={pending}
                      pendingLabel="Dépôt en cours…"
                      type="button"
                      onClick={() => void action("submit")}
                    >
                      Déposer mon dossier
                    </AsyncButton>
                  ) : !editable ? (
                    <p className="rounded-xl bg-[#edf5ec] p-4">
                      Votre dossier est en suivi. Les modifications seront
                      possibles si le consulat vous demande des corrections.
                    </p>
                  ) : null}
                </>
              )}
            </div>
            {editable ? (
              <div className="mt-8 flex flex-col gap-3 border-t pt-6 sm:flex-row">
                <div className="min-w-0 sm:flex-1">
                  <AsyncButton
                    type="button"
                    variant="secondary"
                    pending={pending}
                    onClick={() => void action("save")}
                  >
                    Enregistrer le brouillon
                  </AsyncButton>
                </div>
                {step < total - 1 ? (
                  <div className="min-w-0 sm:flex-1">
                    <AsyncButton
                      type="button"
                      pending={pending}
                      onClick={() => void action("next")}
                    >
                      Enregistrer et continuer →
                    </AsyncButton>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      )}
      {app && !editable && app.status !== "awaiting_payment" ? (
        <ApplicationTracking applicationKey={applicationKey} />
      ) : null}
    </JourneyShell>
  );
}
