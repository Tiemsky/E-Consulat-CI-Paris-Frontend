"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n/locale-provider";
import { PasswordChecklist, PasswordMismatch } from "@/components/auth/password-checklist";
import { canSubmitPassword } from "@/lib/password-rules";
import { AuthShell } from "@/components/auth/auth-shell";
import { AsyncButton, AuthField, FormAlert, PasswordField } from "@/components/auth/auth-form";
import { authRequest, AuthApiError, firstFieldError } from "@/lib/auth-api";
import { setSessionStorageValue } from "@/lib/session-storage";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthApiError | null>(null);
  const [localError, setLocalError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLocalError("");
    if (password !== confirmation) {
      setLocalError(t("pw.mismatch"));
      return;
    }

    setPending(true);
    try {
      await authRequest("/auth/register", {
        body: { last_name: lastName.trim(), first_name: firstName.trim(), email: email.trim(), password, password_confirmation: confirmation },
      });
      setSessionStorageValue("econsulat.pending-email", email.trim());
      router.push("/verify-email");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught : new AuthApiError(t("auth.register.failed"), 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      eyebrow={t("auth.register.eyebrow")}
      title={t("auth.register.title")}
      description={t("auth.register.description")}
      footer={<>{t("auth.register.haveAccount")} <Link href="/login" className="font-semibold text-[#145c40] underline-offset-4 hover:underline">{t("auth.login.submit")}</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error ? <FormAlert>{error.message}</FormAlert> : null}
        {localError ? <FormAlert>{localError}</FormAlert> : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <AuthField label={t("auth.lastName")} name="last_name" autoComplete="family-name" value={lastName} onChange={setLastName} error={firstFieldError(error, "last_name")} />
          <AuthField label={t("auth.firstName")} name="first_name" autoComplete="given-name" value={firstName} onChange={setFirstName} error={firstFieldError(error, "first_name")} />
        </div>
        <AuthField label={t("auth.email")} name="email" type="email" autoComplete="email" value={email} onChange={setEmail} error={firstFieldError(error, "email")} />
        <PasswordField label={t("auth.password")} name="password" autoComplete="new-password" value={password} onChange={setPassword} error={firstFieldError(error, "password")} minLength={10} />
        <PasswordField label={t("auth.passwordConfirm")} name="password_confirmation" autoComplete="new-password" value={confirmation} onChange={setConfirmation} error={firstFieldError(error, "password_confirmation")} minLength={10} />
        <PasswordMismatch password={password} confirmation={confirmation} />
        <PasswordChecklist value={password} />
        <p className="text-xs leading-5 text-muted-foreground">{t("auth.register.note")}</p>
        <AsyncButton pending={pending} disabled={!canSubmitPassword(password, confirmation)} pendingLabel={t("auth.register.pending")}>{t("auth.register.submit")}</AsyncButton>
      </form>
    </AuthShell>
  );
}
