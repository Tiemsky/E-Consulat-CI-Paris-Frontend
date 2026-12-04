"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton, FormAlert, PasswordField } from "@/components/auth/auth-form";
import { PasswordChecklist, PasswordMismatch } from "@/components/auth/password-checklist";
import { canSubmitPassword } from "@/lib/password-rules";
import { AdminShell } from "@/components/admin/admin-shell";
import { StaffShell } from "@/components/staff/staff-shell";
import { ExpressPageTitle, ExpressShell } from "@/components/express/express-shell";
import { AuthApiError, firstFieldError, type AuthUser } from "@/lib/auth-api";
import { setSessionStorageValue } from "@/lib/session-storage";

/** Comptes antérieurs sans prénom/nom séparés : on déduit depuis le nom complet. */
function splitName(user: AuthUser | null | undefined): { first: string; last: string } {
  if (!user) return { first: "", last: "" };
  if (user.first_name || user.last_name) return { first: user.first_name ?? "", last: user.last_name ?? "" };
  const parts = user.name.trim().split(/\s+/);
  return { first: parts.slice(0, -1).join(" "), last: parts.at(-1) ?? "" };
}

export default function AccountSecurityPage() {
  const router = useRouter();
  const { user, isCheckingSession, clearSession, authenticatedRequest, updateUser } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthApiError | null>(null);
  const [localError, setLocalError] = useState("");
  const [firstNameDraft, setFirstNameDraft] = useState<string | null>(null);
  const [lastNameDraft, setLastNameDraft] = useState<string | null>(null);
  const [profilePending, setProfilePending] = useState(false);
  const [profileError, setProfileError] = useState<AuthApiError | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  async function handleProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileSaved(false);
    setProfilePending(true);
    try {
      const current = splitName(user);
      const response = await authenticatedRequest<AuthUser>("/auth/profile", {
        method: "PUT",
        body: { first_name: (firstNameDraft ?? current.first).trim(), last_name: (lastNameDraft ?? current.last).trim() },
      });
      updateUser(response.data as AuthUser);
      setFirstNameDraft(null);
      setLastNameDraft(null);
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
      <PasswordField label="Nouveau mot de passe" name="new_password" autoComplete="new-password" value={newPassword} onChange={setNewPassword} error={firstFieldError(error, "new_password")} minLength={10} />
      <PasswordField label="Confirmer le nouveau mot de passe" name="new_password_confirmation" autoComplete="new-password" value={confirmation} onChange={setConfirmation} minLength={10} />
      <PasswordMismatch password={newPassword} confirmation={confirmation} />
      <PasswordChecklist value={newPassword} />
      <AsyncButton pending={pending} disabled={!canSubmitPassword(newPassword, confirmation)} pendingLabel="Mise à jour…">Modifier le mot de passe</AsyncButton>
      <Link href="/" className="inline-flex min-h-10 w-full items-center justify-center text-sm font-medium text-[#53675b] hover:text-[#145c40]">Annuler</Link>
    </form>
  );

  const names = splitName(user);

  const content = (
    <>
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-last-name" className="mb-1.5 block text-sm font-medium text-gray-800">Nom</label>
                <input id="profile-last-name" name="last_name" autoComplete="family-name" required maxLength={100} className="field-input" value={lastNameDraft ?? names.last} onChange={(event) => { setLastNameDraft(event.target.value); setProfileSaved(false); }} />
                {firstFieldError(profileError, "last_name") ? <p className="mt-1 text-xs text-red-800">{firstFieldError(profileError, "last_name")}</p> : null}
              </div>
              <div>
                <label htmlFor="profile-first-name" className="mb-1.5 block text-sm font-medium text-gray-800">Prénoms</label>
                <input id="profile-first-name" name="first_name" autoComplete="given-name" required maxLength={100} className="field-input" value={firstNameDraft ?? names.first} onChange={(event) => { setFirstNameDraft(event.target.value); setProfileSaved(false); }} />
                {firstFieldError(profileError, "first_name") ? <p className="mt-1 text-xs text-red-800">{firstFieldError(profileError, "first_name")}</p> : null}
              </div>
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
    </>
  );

  if (user.role === "consular_admin") return <AdminShell>{content}</AdminShell>;
  if (user.role === "agent" || user.role === "supervisor") return <StaffShell>{content}</StaffShell>;
  return <ExpressShell>{content}</ExpressShell>;
}
