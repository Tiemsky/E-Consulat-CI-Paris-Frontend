"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PasswordChecklist, PasswordMismatch } from "@/components/auth/password-checklist";
import { canSubmitPassword } from "@/lib/password-rules";
import { AuthShell } from "@/components/auth/auth-shell";
import { AsyncButton, AuthField, FormAlert, PasswordField } from "@/components/auth/auth-form";
import { authRequest, AuthApiError, firstFieldError } from "@/lib/auth-api";
import { setSessionStorageValue } from "@/lib/session-storage";

export default function RegisterPage() {
  const router = useRouter();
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
      setLocalError("Les deux mots de passe ne correspondent pas.");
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
      setError(caught instanceof AuthApiError ? caught : new AuthApiError("La création du compte a échoué. Réessayez.", 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Créer un espace personnel"
      title="Commencez vos démarches"
      description="Créez votre compte. Un code de confirmation sera envoyé à votre adresse e-mail."
      footer={<>Vous avez déjà un compte ? <Link href="/login" className="font-semibold text-[#145c40] underline-offset-4 hover:underline">Se connecter</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error ? <FormAlert>{error.message}</FormAlert> : null}
        {localError ? <FormAlert>{localError}</FormAlert> : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <AuthField label="Nom" name="last_name" autoComplete="family-name" value={lastName} onChange={setLastName} error={firstFieldError(error, "last_name")} />
          <AuthField label="Prénoms" name="first_name" autoComplete="given-name" value={firstName} onChange={setFirstName} error={firstFieldError(error, "first_name")} />
        </div>
        <AuthField label="Adresse e-mail" name="email" type="email" autoComplete="email" value={email} onChange={setEmail} error={firstFieldError(error, "email")} />
        <PasswordField label="Mot de passe" name="password" autoComplete="new-password" value={password} onChange={setPassword} error={firstFieldError(error, "password")} minLength={10} />
        <PasswordField label="Confirmer le mot de passe" name="password_confirmation" autoComplete="new-password" value={confirmation} onChange={setConfirmation} error={firstFieldError(error, "password_confirmation")} minLength={10} />
        <PasswordMismatch password={password} confirmation={confirmation} />
        <PasswordChecklist value={password} />
        <p className="text-xs leading-5 text-muted-foreground">En créant votre compte, vous pourrez préparer et suivre les demandes proposées par le Consulat.</p>
        <AsyncButton pending={pending} disabled={!canSubmitPassword(password, confirmation)} pendingLabel="Création du compte…">Créer mon espace</AsyncButton>
      </form>
    </AuthShell>
  );
}
