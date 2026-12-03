"use client";

import { useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";

/** ISO yyyy-mm-dd -> jj/mm/aaaa */
export function isoToFrench(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

/** jj/mm/aaaa -> ISO, or null when the date does not exist (31/02/2020 is rejected). */
export function frenchToIso(text: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const valid = date.getUTCFullYear() === Number(year) && date.getUTCMonth() === Number(month) - 1 && date.getUTCDate() === Number(day);
  return valid ? `${year}-${month}-${day}` : null;
}

/** Inserts the slashes while typing: 31121990 -> 31/12/1990. */
export function maskFrenchDate(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

type DateFieldProps = {
  id: string;
  /** ISO value (yyyy-mm-dd) or empty string; the form always stores ISO. */
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
  required?: boolean;
  min?: string;
  max?: string;
  className?: string;
  describedBy?: string;
};

export function DateField({ id, value, onChange, disabled, required, min, max, className = "field-input", describedBy }: DateFieldProps) {
  const { t } = useI18n();
  const nativeRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const text = draft ?? isoToFrench(value);
  const hintId = `${id}-hint`;

  function commit(next: string) {
    setDraft(next);
    if (next === "") {
      setInvalid(false);
      onChange("");
      return;
    }
    if (next.length < 10) {
      setInvalid(false);
      return;
    }
    const iso = frenchToIso(next);
    const outOfRange = iso !== null && ((min && iso < min) || (max && iso > max));
    setInvalid(iso === null || Boolean(outOfRange));
    if (iso !== null && !outOfRange) onChange(iso);
  }

  return (
    <div>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={t("field.date.placeholder")}
          maxLength={10}
          disabled={disabled}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={[hintId, describedBy].filter(Boolean).join(" ")}
          className={`${className} pr-11`}
          value={text}
          onChange={(event) => commit(maskFrenchDate(event.target.value))}
          onBlur={() => {
            if (!invalid) setDraft(null);
          }}
        />
        <input
          ref={nativeRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          min={min}
          max={max}
          value={value}
          disabled={disabled}
          className="pointer-events-none absolute right-0 top-0 h-full w-11 opacity-0"
          onChange={(event) => {
            setDraft(null);
            setInvalid(false);
            onChange(event.target.value);
          }}
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={t("field.date.open")}
          onClick={() => nativeRef.current?.showPicker?.()}
          className="absolute right-0 top-0 flex h-full w-11 items-center justify-center text-[#52645c] hover:text-[#145c40] disabled:opacity-50"
        >
          <CalendarDays className="size-4" aria-hidden="true" />
        </button>
      </div>
      <p id={hintId} className={`mt-1 text-xs ${invalid ? "text-red-800" : "text-[#52645c]"}`} role={invalid ? "alert" : undefined}>
        {invalid ? t("field.date.invalid") : t("field.date.format")}
      </p>
    </div>
  );
}
