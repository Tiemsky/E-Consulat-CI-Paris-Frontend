"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n/locale-provider";
import { AuthShell } from "@/components/auth/auth-shell";
import { AsyncButton, AuthField, FormAlert, FormSuccess } from "@/components/auth/auth-form";
import { authRequest, AuthApiError } from "@/lib/auth-api";
import { setSessionStorageValue } from "@/lib/session-storage";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await authRequest("/auth/forgot-password", { body: { email: email.trim() } });
      setSent(true);
      setSessionStorageValue("econsulat.recovery-email", email.trim());
      router.push("/reset-password");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : t("auth.forgot.failed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell eyebrow={t("auth.forgot.eyebrow")} title={t("auth.forgot.title")} description={t("auth.forgot.description")} footer={<Link href="/login" className="font-semibold text-[#145c40] underline-offset-4 hover:underline">{t("auth.backToLogin")}</Link>}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error ? <FormAlert>{error}</FormAlert> : null}
        {sent ? <FormSuccess>{t("auth.forgot.sent")}</FormSuccess> : null}
        <AuthField label={t("auth.email")} name="email" type="email" autoComplete="email" value={email} onChange={setEmail} />
        <AsyncButton pending={pending} pendingLabel={t("auth.forgot.pending")}>{t("auth.forgot.submit")}</AsyncButton>
      </form>
    </AuthShell>
  );
}
