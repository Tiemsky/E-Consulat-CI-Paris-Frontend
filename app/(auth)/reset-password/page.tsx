"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { PasswordChecklist, PasswordMismatch } from "@/components/auth/password-checklist";
import { canSubmitPassword } from "@/lib/password-rules";
import { useI18n } from "@/components/i18n/locale-provider";
import { AuthShell } from "@/components/auth/auth-shell";
import { AsyncButton, FormAlert, FormSuccess, OtpField, PasswordField } from "@/components/auth/auth-form";
import { authRequest, AuthApiError } from "@/lib/auth-api";
import { removeSessionStorageValue, setSessionStorageValue, useSessionStorageValue } from "@/lib/session-storage";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { t } = useI18n();
  const email = useSessionStorageValue("econsulat.recovery-email");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [verified, setVerified] = useState(false);
  const [pendingAction, setPendingAction] = useState<"verify" | "reset" | "resend" | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPendingAction("verify");
    setError("");
    setLocalError("");
    try {
      await authRequest("/auth/verify-reset-otp", { body: { email, otp } });
      setVerified(true);
      setSuccess(t("auth.reset.codeOk"));
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : t("auth.reset.verifyFailed"));
    } finally {
      setPendingAction(null);
    }
  }

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLocalError("");
    if (password !== confirmation) {
      setLocalError(t("pw.mismatch"));
      return;
    }

    setPendingAction("reset");
    try {
      await authRequest("/auth/reset-password", {
        body: { email, otp, password, password_confirmation: confirmation },
      });
      removeSessionStorageValue("econsulat.recovery-email");
      setSessionStorageValue("econsulat.auth-notice", t("auth.reset.notice"));
      router.push("/login");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : t("auth.reset.failed"));
    } finally {
      setPendingAction(null);
    }
  }

  async function handleResend() {
    setError("");
    setSuccess("");
    setPendingAction("resend");
    try {
      await authRequest("/auth/forgot-password", { body: { email } });
      setSuccess(t("auth.reset.resent"));
      setSecondsLeft(60);
      setVerified(false);
      setOtp("");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : t("auth.code.sendFailed"));
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <AuthShell eyebrow={t("auth.reset.eyebrow")} title={t("auth.reset.title")} description={email ? <>{t("auth.reset.sentTo", { email: "\u0000" }).split("\u0000").flatMap((part, index) => index === 0 ? [part] : [<strong key="email" className="break-all font-semibold text-[#30483a]">{email}</strong>, part])}</> : t("auth.reset.noEmail")} footer={<Link href="/login" className="font-semibold text-[#145c40] underline-offset-4 hover:underline">{t("auth.backToLogin")}</Link>}>
      {error ? <div className="mb-5"><FormAlert>{error}</FormAlert></div> : null}
      {success ? <div className="mb-5"><FormSuccess>{success}</FormSuccess></div> : null}
      {!verified ? (
        <form onSubmit={handleVerify} className="space-y-5">
          <OtpField value={otp} onChange={setOtp} />
          <AsyncButton pending={pendingAction === "verify"} pendingLabel={t("auth.verify.pending")} disabled={!email || otp.length !== 6 || pendingAction !== null}>{t("auth.reset.verify")}</AsyncButton>
          <AsyncButton type="button" variant="secondary" pending={pendingAction === "resend"} pendingLabel={t("auth.forgot.pending")} disabled={!email || secondsLeft > 0 || pendingAction !== null} onClick={handleResend}>
            {secondsLeft > 0 ? t("auth.resend.wait", { seconds: secondsLeft }) : t("auth.resend")}
          </AsyncButton>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-5">
          {localError ? <FormAlert>{localError}</FormAlert> : null}
          <PasswordField label={t("auth.reset.newPassword")} name="password" autoComplete="new-password" value={password} onChange={setPassword} minLength={10} />
          <PasswordField label={t("auth.passwordConfirm")} name="password_confirmation" autoComplete="new-password" value={confirmation} onChange={setConfirmation} minLength={10} />
          <PasswordMismatch password={password} confirmation={confirmation} />
          <PasswordChecklist value={password} />
          <AsyncButton pending={pendingAction === "reset"} pendingLabel={t("auth.reset.updating")} disabled={pendingAction !== null || !canSubmitPassword(password, confirmation)}>{t("auth.reset.submit")}</AsyncButton>
        </form>
      )}
    </AuthShell>
  );
}
