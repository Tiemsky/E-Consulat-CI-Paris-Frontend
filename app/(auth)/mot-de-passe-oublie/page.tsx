"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { AsyncButton, AuthField, FormAlert, FormSuccess } from "@/components/auth/auth-form";
import { authRequest, AuthApiError } from "@/lib/auth-api";
import { setSessionStorageValue } from "@/lib/session-storage";

export default function ForgotPasswordPage() {
  const router = useRouter();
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
      router.push("/reinitialiser-mot-de-passe");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught.message : "La demande n’a pas abouti. Réessayez.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell eyebrow="Récupération du compte" title="Réinitialiser le mot de passe" description="Indiquez l’adresse e-mail de votre compte. Si elle correspond à un compte confirmé, un code de récupération vous sera envoyé." footer={<Link href="/connexion" className="font-semibold text-[#087a43] underline-offset-4 hover:underline">Retour à la connexion</Link>}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error ? <FormAlert>{error}</FormAlert> : null}
        {sent ? <FormSuccess>Votre demande est prise en compte. Vérifiez votre boîte e-mail.</FormSuccess> : null}
        <AuthField label="Adresse e-mail" name="email" type="email" autoComplete="email" value={email} onChange={setEmail} />
        <AsyncButton pending={pending} pendingLabel="Envoi du code…">Recevoir un code</AsyncButton>
      </form>
    </AuthShell>
  );
}
