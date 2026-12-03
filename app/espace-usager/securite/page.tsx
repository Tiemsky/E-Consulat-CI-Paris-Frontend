"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton, FormAlert, PasswordField } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthApiError, firstFieldError } from "@/lib/auth-api";
import { setSessionStorageValue } from "@/lib/session-storage";

export default function AccountSecurityPage() {
  const router = useRouter();
  const { user, isCheckingSession, clearSession, authenticatedRequest } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthApiError | null>(null);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (!isCheckingSession && !user) router.replace("/connexion");
  }, [isCheckingSession, router, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLocalError("");
    if (newPassword !== confirmation) {
      setLocalError("Les deux nouveaux mots de passe ne correspondent pas.");
      return;
    }

    setPending(true);
    try {
      await authenticatedRequest("/auth/change-password", {
        method: "PUT",
        body: {
          current_password: currentPassword,
          new_password: newPassword,
          new_password_confirmation: confirmation,
        },
      });
      clearSession();
      setSessionStorageValue("econsulat.auth-notice", "Votre mot de passe a été modifié. Vous pouvez vous connecter.");
      router.replace("/connexion");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught : new AuthApiError("La modification du mot de passe a échoué.", 0));
    } finally {
      setPending(false);
    }
  }

  if (isCheckingSession || !user) {
    return <main className="grid min-h-screen place-items-center bg-[#f7f8f2] text-sm text-[#53675b]">Vérification de votre session…</main>;
  }

  return (
    <AuthShell eyebrow="Sécurité du compte" title="Modifier le mot de passe" description="Après cette modification, les sessions ouvertes sur vos appareils seront fermées.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error ? <FormAlert>{error.message}</FormAlert> : null}
        {localError ? <FormAlert>{localError}</FormAlert> : null}
        <PasswordField label="Mot de passe actuel" name="current_password" autoComplete="current-password" value={currentPassword} onChange={setCurrentPassword} error={firstFieldError(error, "current_password")} />
        <PasswordField label="Nouveau mot de passe" name="new_password" autoComplete="new-password" value={newPassword} onChange={setNewPassword} error={firstFieldError(error, "new_password")} minLength={10} hint="10 caractères minimum." />
        <PasswordField label="Confirmer le nouveau mot de passe" name="new_password_confirmation" autoComplete="new-password" value={confirmation} onChange={setConfirmation} minLength={10} />
        <AsyncButton pending={pending} pendingLabel="Mise à jour…">Modifier le mot de passe</AsyncButton>
        <Link href="/espace-usager" className="inline-flex min-h-10 w-full items-center justify-center text-sm font-medium text-[#53675b] hover:text-[#087a43]">Annuler</Link>
      </form>
    </AuthShell>
  );
}
