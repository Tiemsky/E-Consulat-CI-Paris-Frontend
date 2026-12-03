"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { AsyncButton, FormAlert, FormSuccess, OtpField } from "@/components/auth/auth-form";
import { authRequest, AuthApiError } from "@/lib/auth-api";
import { removeSessionStorageValue, useSessionStorageValue, setSessionStorageValue } from "@/lib/session-storage";

export default function VerifyEmailPage() {
  const router = useRouter();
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
      setSessionStorageValue("econsulat.auth-notice", "Votre adresse e-mail est confirmée. Vous pouvez vous connecter.");
      router.push("/connexion");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : "La confirmation a échoué. Réessayez.");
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
      setSuccess("Si votre compte doit être confirmé, un nouveau code vient d’être envoyé.");
      setSecondsLeft(60);
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : "Le code n’a pas pu être envoyé.");
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <AuthShell eyebrow="Confirmation de l’adresse" title="Consultez votre e-mail" description={email ? <>Nous avons envoyé un code à <strong className="break-all font-semibold text-[#30483a]">{email}</strong>. Saisissez-le pour activer votre espace.</> : "Saisissez l’adresse e-mail associée à votre compte pour confirmer votre espace."} footer={<Link href="/inscription" className="font-semibold text-[#087a43] underline-offset-4 hover:underline">Modifier l’adresse e-mail</Link>}>
      {!email ? <FormAlert>L’adresse e-mail manque dans le lien. Reprenez la création de votre compte.</FormAlert> : null}
      <form onSubmit={handleVerify} className="space-y-5">
        {error ? <FormAlert>{error}</FormAlert> : null}
        {success ? <FormSuccess>{success}</FormSuccess> : null}
        <OtpField value={otp} onChange={setOtp} />
        <AsyncButton pending={pendingAction === "verify"} pendingLabel="Vérification…" disabled={!email || otp.length !== 6 || pendingAction !== null}>Confirmer mon adresse</AsyncButton>
      </form>
      <div className="mt-4">
        <AsyncButton type="button" variant="secondary" pending={pendingAction === "resend"} pendingLabel="Envoi du code…" disabled={!email || secondsLeft > 0 || pendingAction !== null} onClick={handleResend}>
          {secondsLeft > 0 ? `Renvoyer le code dans ${secondsLeft} s` : "Renvoyer le code"}
        </AsyncButton>
      </div>
    </AuthShell>
  );
}
