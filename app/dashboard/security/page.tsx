"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton, FormAlert, PasswordField } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { ExpressPageTitle, ExpressShell } from "@/components/express/express-shell";
import { AuthApiError, firstFieldError, type AuthUser } from "@/lib/auth-api";
import { setSessionStorageValue } from "@/lib/session-storage";

export default function AccountSecurityPage() {
  const router = useRouter();
  const { user, isCheckingSession, clearSession, authenticatedRequest, updateUser } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthApiError | null>(null);
  const [localError, setLocalError] = useState("");
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [profilePending, setProfilePending] = useState(false);
  const [profileError, setProfileError] = useState<AuthApiError | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  async function handleProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileSaved(false);
    setProfilePending(true);
    try {
      const response = await authenticatedRequest<AuthUser>("/auth/profile", { method: "PUT", body: { name: (displayName ?? user?.name ?? "").trim() } });
      updateUser(response.data as AuthUser);
      setDisplayName(null);
      setProfileSaved(true);
    } catch (caught) {
      setProfileError(caught instanceof AuthApiError ? caught : new AuthApiError("La mise à jour du profil a échoué.", 0));
    } finally {
      setProfilePending(false);
    }
  }

  useEffect(() => {
    if (!isCheckingSession && !user) router.replace("/login");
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
      router.replace("/login");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught : new AuthApiError("La modification du mot de passe a échoué.", 0));
    } finally {
      setPending(false);
    }
  }

  if (isCheckingSession || !user) {
    return <main className="grid min-h-screen place-items-center bg-[#f7f8f2] text-sm text-[#53675b]">Vérification de votre session…</main>;
  }

  const form = (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error ? <FormAlert>{error.message}</FormAlert> : null}
      {localError ? <FormAlert>{localError}</FormAlert> : null}
      <PasswordField label="Mot de passe actuel" name="current_password" autoComplete="current-password" value={currentPassword} onChange={setCurrentPassword} error={firstFieldError(error, "current_password")} />
      <PasswordField label="Nouveau mot de passe" name="new_password" autoComplete="new-password" value={newPassword} onChange={setNewPassword} error={firstFieldError(error, "new_password")} minLength={10} hint="10 caractères minimum." />
      <PasswordField label="Confirmer le nouveau mot de passe" name="new_password_confirmation" autoComplete="new-password" value={confirmation} onChange={setConfirmation} minLength={10} />
      <AsyncButton pending={pending} pendingLabel="Mise à jour…">Modifier le mot de passe</AsyncButton>
      <Link href="/dashboard" className="inline-flex min-h-10 w-full items-center justify-center text-sm font-medium text-[#53675b] hover:text-[#087a43]">Annuler</Link>
    </form>
  );

  if (user.role === "citizen") {
    return (
      <ExpressShell>
        <ExpressPageTitle title="Mon profil" subtitle="Vos informations et la sécurité de votre compte." />
        <div className="mx-auto max-w-xl space-y-6">
          <section className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <span className="bg-theme-icon-bg grid size-14 shrink-0 place-items-center rounded-full text-xl font-bold text-white">{user.name.trim().charAt(0).toLocaleUpperCase("fr-FR")}</span>
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-gray-800">{user.name}</p>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            </div>
          </section>
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="border-theme mb-2 border-b-2 pb-3 text-xl font-semibold text-gray-800">Modifier mon nom</h2>
            <form onSubmit={handleProfile} className="mt-4 space-y-4">
              {profileError ? <FormAlert>{profileError.message}</FormAlert> : null}
              {profileSaved ? <p role="status" className="text-sm font-medium text-[#17603e]">Votre nom a été mis à jour.</p> : null}
              <div>
                <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-gray-800">Nom complet</label>
                <input id="profile-name" name="name" autoComplete="name" required maxLength={150} className="field-input" value={displayName ?? user.name} onChange={(event) => { setDisplayName(event.target.value); setProfileSaved(false); }} aria-invalid={firstFieldError(profileError, "name") ? true : undefined} />
                {firstFieldError(profileError, "name") ? <p className="mt-1 text-xs text-red-800">{firstFieldError(profileError, "name")}</p> : null}
              </div>
              <AsyncButton pending={profilePending} pendingLabel="Enregistrement…">Enregistrer</AsyncButton>
            </form>
          </section>
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="border-theme mb-2 border-b-2 pb-3 text-xl font-semibold text-gray-800">Modifier le mot de passe</h2>
            <p className="mb-5 text-sm text-muted-foreground">Après cette modification, les sessions ouvertes sur vos appareils seront fermées.</p>
            {form}
          </section>
        </div>
      </ExpressShell>
    );
  }

  return (
    <AuthShell eyebrow="Sécurité du compte" title="Modifier le mot de passe" description="Après cette modification, les sessions ouvertes sur vos appareils seront fermées.">
      {form}
    </AuthShell>
  );
}
