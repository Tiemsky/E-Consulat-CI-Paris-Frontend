"use client";

import Link from "next/link";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { PasswordChecklist, PasswordMismatch } from "@/components/auth/password-checklist";
import { canSubmitPassword } from "@/lib/password-rules";
import { AuthShell } from "@/components/auth/auth-shell";
import { AsyncButton, AuthField, FormAlert, FormSuccess, PasswordField } from "@/components/auth/auth-form";
import { useI18n } from "@/components/i18n/locale-provider";
import { authRequest, AuthApiError, firstFieldError } from "@/lib/auth-api";
import type { MessageKey } from "@/lib/i18n/messages";

type InvitationDetails = { email: string; role: string; expires_at: string };

function InvitationForm() {
  const { t, formatDate } = useI18n();
  const token = useSearchParams().get("token") ?? "";
  const [details, setDetails] = useState<InvitationDetails | null>(null);
  const [invalid, setInvalid] = useState(token === "");
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthApiError | null>(null);
  const [localError, setLocalError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (token === "") return;
    let cancelled = false;
    authRequest<InvitationDetails>(`/auth/invitation?token=${encodeURIComponent(token)}`, { method: "GET" })
      .then((response) => { if (!cancelled) setDetails(response.data ?? null); })
      .catch(() => { if (!cancelled) setInvalid(true); });
    return () => { cancelled = true; };
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLocalError("");
    if (password !== confirmation) {
      setLocalError(t("inv.accept.mismatch"));
      return;
    }
    setPending(true);
    try {
      await authRequest("/auth/invitation/accept", {
        body: { token, first_name: firstName.trim(), last_name: lastName.trim(), password, password_confirmation: confirmation },
      });
      setDone(true);
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught : new AuthApiError(t("inv.accept.invalid"), 0));
    } finally {
      setPending(false);
    }
  }

  const role = details ? t(`role.${details.role}` as MessageKey).toLowerCase() : "";

  return (
    <AuthShell eyebrow={t("shell.workspace")} title={t("inv.accept.title")} description={details ? t("inv.accept.intro", { role }) : undefined}>
      {invalid ? <FormAlert>{t("inv.accept.invalid")}</FormAlert> : null}
      {done ? (
        <div className="space-y-5">
          <FormSuccess>{t("inv.accept.done")}</FormSuccess>
          <Link href="/login" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#145c40] px-5 text-sm font-semibold text-white hover:bg-[#123d2d]">{t("inv.accept.login")}</Link>
        </div>
      ) : null}
      {details && !done ? (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error ? <FormAlert>{error.message}</FormAlert> : null}
          {localError ? <FormAlert>{localError}</FormAlert> : null}
          <AuthField label={t("inv.accept.email")} name="email" type="email" value={details.email} onChange={() => undefined} disabled />
          <p className="-mt-3 text-sm text-muted-foreground">{t("inv.accept.expires", { date: formatDate(details.expires_at, { dateStyle: "short", timeStyle: "short" }) })}</p>
          <AuthField label={t("inv.accept.last")} name="last_name" autoComplete="family-name" value={lastName} onChange={setLastName} error={firstFieldError(error, "last_name")} />
          <AuthField label={t("inv.accept.first")} name="first_name" autoComplete="given-name" value={firstName} onChange={setFirstName} error={firstFieldError(error, "first_name")} />
          <PasswordField label={t("inv.accept.password")} name="password" autoComplete="new-password" value={password} onChange={setPassword} error={firstFieldError(error, "password")} minLength={10} />
          <PasswordField label={t("inv.accept.confirm")} name="password_confirmation" autoComplete="new-password" value={confirmation} onChange={setConfirmation} error={firstFieldError(error, "password_confirmation")} minLength={10} />
          <PasswordMismatch password={password} confirmation={confirmation} />
          <PasswordChecklist value={password} />
          <AsyncButton pending={pending} disabled={!canSubmitPassword(password, confirmation)} pendingLabel="…">{t("inv.accept.submit")}</AsyncButton>
        </form>
      ) : null}
    </AuthShell>
  );
}

export default function InvitationPage() {
  return <Suspense fallback={null}><InvitationForm /></Suspense>;
}
