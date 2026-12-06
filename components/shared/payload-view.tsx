"use client";

import { useI18n } from "@/components/i18n/locale-provider";
import { localized } from "@/lib/localized";
import type { SchemaField, SchemaStep } from "@/lib/types";

const hiddenTypes = new Set(["file", "image", "document", "upload", "signature"]);

function fieldLabel(field: SchemaField, locale: string): string {
  return localized(field, "label", locale) ?? field.label ?? field.field_key;
}

function optionLabel(field: SchemaField, value: unknown, locale: string): string {
  const option = field.options?.find((item) => item.value === value);
  return option ? (localized(option, "label", locale) ?? option.label ?? String(value)) : String(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function ValueView({ field, value }: { field: SchemaField; value: unknown }) {
  const { t, locale } = useI18n();

  if (typeof value === "boolean") return <>{value ? t("common.yes") : t("common.no")}</>;
  if (Array.isArray(value)) {
    if (value.length > 0 && value.every(isRecord) && field.sub_fields?.length) {
      return (
        <ol className="space-y-2">
          {value.map((row, index) => (
            <li key={index} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <FieldList fields={field.sub_fields ?? []} payload={row} />
            </li>
          ))}
        </ol>
      );
    }
    return <>{value.map((item) => optionLabel(field, item, locale)).join(", ")}</>;
  }
  if (isRecord(value)) return <>{Object.values(value).map(String).join(" · ")}</>;
  return <>{optionLabel(field, value, locale)}</>;
}

function visibleFields(fields: SchemaField[], payload: Record<string, unknown>): SchemaField[] {
  return fields.filter((field) => !hiddenTypes.has(field.type) && payload[field.field_key] !== undefined && payload[field.field_key] !== null && payload[field.field_key] !== "");
}

function FieldList({ fields, payload }: { fields: SchemaField[]; payload: Record<string, unknown> }) {
  const { locale } = useI18n();
  const visible = visibleFields(fields, payload);

  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {visible.map((field) => (
        <div key={field.field_key} className="min-w-0">
          <dt className="text-xs font-bold uppercase tracking-[.12em] text-muted-foreground">{fieldLabel(field, locale)}</dt>
          <dd className="mt-1 break-words text-sm text-gray-800"><ValueView field={field} value={payload[field.field_key]} /></dd>
        </div>
      ))}
    </dl>
  );
}

/** Affiche les informations déclarées par l'usager, regroupées par étape du formulaire. */
export function PayloadView({ steps, payload }: { steps: SchemaStep[]; payload: Record<string, unknown> }) {
  const { locale } = useI18n();
  return (
    <div className="space-y-6">
      {steps.filter((step) => visibleFields(step.fields, payload).length > 0).map((step) => (
        <section key={step.slug}>
          {localized(step, "title", locale) ? <h3 className="mb-3 text-sm font-semibold text-gray-900">{localized(step, "title", locale)}</h3> : null}
          <FieldList fields={step.fields} payload={payload} />
        </section>
      ))}
    </div>
  );
}
