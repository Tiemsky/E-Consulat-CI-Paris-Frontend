"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n/locale-provider";
import { AuthShell } from "@/components/auth/auth-shell";
import { AsyncButton, FormAlert, FormSuccess, OtpField } from "@/components/auth/auth-form";
import { authRequest, AuthApiError } from "@/lib/auth-api";
import { removeSessionStorageValue, useSessionStorageValue, setSessionStorageValue } from "@/lib/session-storage";

export default function VerifyEmailPage() {
  const router = useRouter();
  const { t } = useI18n();
  const email = useSessionStorageValue("econsulat.pending-email");
  const [otp, setOtp] = useState("");
  const [pendingAction, setPendingAction] = useState<"verify" | "resend" | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(60);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPendingAction("verify");
    setError("");
    try {
      await authRequest("/auth/verify-email", { body: { email, otp } });
      removeSessionStorageValue("econsulat.pending-email");
      setSessionStorageValue("econsulat.auth-notice", t("auth.verify.notice"));
      router.push("/login");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : t("auth.verify.failed"));
    } finally {
      setPendingAction(null);
    }
  }

  async function handleResend() {
    setPendingAction("resend");
    setError("");
    setSuccess("");
    try {
      await authRequest("/auth/resend-code", { body: { email } });
      setSuccess(t("auth.verify.resent"));
      setSecondsLeft(60);
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : t("auth.code.sendFailed"));
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <AuthShell eyebrow={t("auth.verify.eyebrow")} title={t("auth.verify.title")} description={email ? <>{t("auth.verify.sentTo", { email: "\u0000" }).split("\u0000").flatMap((part, index) => index === 0 ? [part] : [<strong key="email" className="break-all font-semibold text-[#30483a]">{email}</strong>, part])}</> : t("auth.verify.noEmail")} footer={<Link href="/register" className="font-semibold text-[#145c40] underline-offset-4 hover:underline">{t("auth.verify.change")}</Link>}>
      {!email ? <FormAlert>{t("auth.verify.missing")}</FormAlert> : null}
      <form onSubmit={handleVerify} className="space-y-5">
        {error ? <FormAlert>{error}</FormAlert> : null}
        {success ? <FormSuccess>{success}</FormSuccess> : null}
        <OtpField value={otp} onChange={setOtp} />
        <AsyncButton pending={pendingAction === "verify"} pendingLabel={t("auth.verify.pending")} disabled={!email || otp.length !== 6 || pendingAction !== null}>{t("auth.verify.submit")}</AsyncButton>
      </form>
      <div className="mt-4">
        <AsyncButton type="button" variant="secondary" pending={pendingAction === "resend"} pendingLabel={t("auth.forgot.pending")} disabled={!email || secondsLeft > 0 || pendingAction !== null} onClick={handleResend}>
          {secondsLeft > 0 ? t("auth.resend.wait", { seconds: secondsLeft }) : t("auth.resend")}
        </AsyncButton>
      </div>
    </AuthShell>
  );
}
