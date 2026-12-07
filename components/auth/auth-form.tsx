"use client";

import { useId, useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AuthField({
  label,
  name,
  type = "text",
  autoComplete,
  placeholder,
  error,
  required = true,
  inputMode,
  maxLength,
  value,
  onChange,
  disabled,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-[#30483a]">{label}{required ? <span aria-hidden="true" className="text-[#b45b20]"> *</span> : null}</label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required={required}
        inputMode={inputMode}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "h-12 w-full rounded-md border bg-white px-4 text-base text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-[#16824a] focus-visible:ring-4 focus-visible:ring-[#16824a]/12 disabled:cursor-not-allowed disabled:bg-[#f5f6f2]",
          error ? "border-[#c24135]" : "border-input",
        )}
      />
      {error ? <p id={errorId} className="text-sm text-[#a33128]" role="alert">{error}</p> : null}
    </div>
  );
}

export function PasswordField({
  label,
  name,
  autoComplete,
  value,
  onChange,
  error,
  hint,
  minLength,
}: {
  label: string;
  name: string;
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  minLength?: number;
}) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-[#30483a]">{label}<span aria-hidden="true" className="text-[#b45b20]"> *</span></label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={minLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={[hint ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined}
          className={cn(
            "h-12 w-full rounded-md border bg-white px-4 pr-12 text-base text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-[#16824a] focus-visible:ring-4 focus-visible:ring-[#16824a]/12",
            error ? "border-[#c24135]" : "border-input",
          )}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? t("auth.password.hide") : t("auth.password.show")}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-muted-foreground transition hover:text-[#145c40] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#16824a]"
        >
          {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>
      {hint ? <p id={hintId} className="text-sm leading-5 text-[#52645c]">{hint}</p> : null}
      {error ? <p id={errorId} className="text-sm text-[#a33128]" role="alert">{error}</p> : null}
    </div>
  );
}

export function OtpField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { t } = useI18n();
  return (
    <AuthField
      label={t("auth.otp.label")}
      name="otp"
      value={value}
      onChange={(input) => onChange(input.replace(/\D/g, "").slice(0, 6))}
      error={error}
      placeholder="000000"
      autoComplete="one-time-code"
      inputMode="numeric"
      maxLength={6}
    />
  );
}

export function AsyncButton({
  children,
  pending,
  pendingLabel,
  variant = "primary",
  disabled = false,
  type = "submit",
  onClick,
}: {
  children: React.ReactNode;
  pending: boolean;
  pendingLabel?: string;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  type?: "submit" | "button";
  onClick?: () => void;
}) {
  const { t } = useI18n();
  const busyLabel = pendingLabel ?? t("auth.busy");
  return (
    <Button
      type={type}
      onClick={onClick}
      disabled={disabled || pending}
      aria-busy={pending}
      variant={variant === "primary" ? "default" : "outline"}
      size="lg"
      className={cn(
        "h-12 w-full rounded-md px-5 text-sm font-semibold transition focus-visible:ring-4 focus-visible:ring-[#16824a]/20 disabled:cursor-not-allowed disabled:opacity-65",
        variant === "primary"
          ? "bg-[#145c40] text-white hover:bg-[#123d2d]"
          : "border-input bg-white text-[#31523e] hover:bg-[#f5f8f2]",
      )}
    >
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
      <span>{pending ? busyLabel : children}</span>
      {pending ? <span className="sr-only" role="status">{busyLabel}</span> : null}
    </Button>
  );
}

export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-md border border-[#f0ceca] bg-[#fff4f2] px-4 py-3 text-sm leading-5 text-[#8e2d25]">
      {children}
    </div>
  );
}

export function FormSuccess({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="rounded-md border border-[#d4e8d5] bg-[#f0f8ef] px-4 py-3 text-sm leading-5 text-[#245b35]">
      {children}
    </div>
  );
}
