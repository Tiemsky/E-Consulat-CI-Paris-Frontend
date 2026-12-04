"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { PasswordChecklist, PasswordMismatch } from "@/components/auth/password-checklist";
import { canSubmitPassword } from "@/lib/password-rules";
import { AuthShell } from "@/components/auth/auth-shell";
import { AsyncButton, FormAlert, FormSuccess, OtpField, PasswordField } from "@/components/auth/auth-form";
import { authRequest, AuthApiError } from "@/lib/auth-api";
import { removeSessionStorageValue, setSessionStorageValue, useSessionStorageValue } from "@/lib/session-storage";

export default function ResetPasswordPage() {
  const router = useRouter();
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
      setSuccess("Code confirmé. Choisissez maintenant un nouveau mot de passe.");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : "La vérification du code a échoué.");
    } finally {
      setPendingAction(null);
    }
  }

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLocalError("");
    if (password !== confirmation) {
      setLocalError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setPendingAction("reset");
    try {
      await authRequest("/auth/reset-password", {
        body: { email, otp, password, password_confirmation: confirmation },
      });
      removeSessionStorageValue("econsulat.recovery-email");
      setSessionStorageValue("econsulat.auth-notice", "Votre mot de passe a été modifié. Vous pouvez vous connecter.");
      router.push("/login");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : "La réinitialisation a échoué.");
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
      setSuccess("Si un compte confirmé correspond à cette adresse, un nouveau code a été envoyé.");
      setSecondsLeft(60);
      setVerified(false);
      setOtp("");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : "Le code n’a pas pu être envoyé.");
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <AuthShell eyebrow="Sécurité du compte" title="Choisir un nouveau mot de passe" description={email ? <>Si un compte confirmé correspond à <strong className="break-all font-semibold text-[#30483a]">{email}</strong>, un code de récupération a été envoyé. Saisissez-le ici pour continuer.</> : "L’adresse e-mail de récupération manque. Recommencez la demande."} footer={<Link href="/login" className="font-semibold text-[#145c40] underline-offset-4 hover:underline">Retour à la connexion</Link>}>
      {error ? <div className="mb-5"><FormAlert>{error}</FormAlert></div> : null}
      {success ? <div className="mb-5"><FormSuccess>{success}</FormSuccess></div> : null}
      {!verified ? (
        <form onSubmit={handleVerify} className="space-y-5">
          <OtpField value={otp} onChange={setOtp} />
          <AsyncButton pending={pendingAction === "verify"} pendingLabel="Vérification…" disabled={!email || otp.length !== 6 || pendingAction !== null}>Vérifier le code</AsyncButton>
          <AsyncButton type="button" variant="secondary" pending={pendingAction === "resend"} pendingLabel="Envoi du code…" disabled={!email || secondsLeft > 0 || pendingAction !== null} onClick={handleResend}>
            {secondsLeft > 0 ? `Renvoyer le code dans ${secondsLeft} s` : "Renvoyer le code"}
          </AsyncButton>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-5">
          {localError ? <FormAlert>{localError}</FormAlert> : null}
          <PasswordField label="Nouveau mot de passe" name="password" autoComplete="new-password" value={password} onChange={setPassword} minLength={10} />
          <PasswordField label="Confirmer le mot de passe" name="password_confirmation" autoComplete="new-password" value={confirmation} onChange={setConfirmation} minLength={10} />
          <PasswordMismatch password={password} confirmation={confirmation} />
          <PasswordChecklist value={password} />
          <AsyncButton pending={pendingAction === "reset"} pendingLabel="Mise à jour…" disabled={pendingAction !== null || !canSubmitPassword(password, confirmation)}>Enregistrer le nouveau mot de passe</AsyncButton>
        </form>
      )}
    </AuthShell>
  );
}
