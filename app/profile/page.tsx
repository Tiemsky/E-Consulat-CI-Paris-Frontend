"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton, AuthField, FormAlert, PasswordField } from "@/components/auth/auth-form";
import { PasswordChecklist, PasswordMismatch } from "@/components/auth/password-checklist";
import { canSubmitPassword } from "@/lib/password-rules";
import { BadgeCheck, Languages, LoaderCircle, ShieldCheck, UserRound } from "lucide-react";
import { Panel, StatusPill, SuccessBanner } from "@/components/shared/ui-kit";
import type { MessageKey } from "@/lib/i18n/messages";
import { useI18n } from "@/components/i18n/locale-provider";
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
  const { t, locale, setLocale } = useI18n();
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
      if (!response.data) throw new AuthApiError(t("profile.updateFailed"), 0);
      updateUser(response.data);
      setFirstNameDraft(null);
      setLastNameDraft(null);
      setProfileSaved(true);
    } catch (caught) {
      setProfileError(caught instanceof AuthApiError ? caught : new AuthApiError(t("profile.updateFailed"), 0));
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
      setLocalError(t("profile.passwordMismatch"));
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
      setSessionStorageValue("econsulat.auth-notice", t("auth.reset.notice"));
      router.replace("/login");
    } catch (caught) {
      setError(caught instanceof AuthApiError ? caught : new AuthApiError(t("profile.passwordFailed"), 0));
    } finally {
      setPending(false);
    }
  }

  if (isCheckingSession || !user) {
    return <main className="grid min-h-screen place-items-center bg-[#f6f7f4] px-6 text-[#52645c]"><p role="status" className="flex items-center gap-3"><LoaderCircle aria-hidden="true" className="size-5 animate-spin" />{t("profile.loading")}</p></main>;
  }

  const form = (
    <form onSubmit={handleSubmit} className="space-y-5" aria-busy={pending}>
      {error ? <FormAlert>{error.message}</FormAlert> : null}
      {localError ? <FormAlert>{localError}</FormAlert> : null}
      <PasswordField label={t("profile.currentPassword")} name="current_password" autoComplete="current-password" value={currentPassword} onChange={setCurrentPassword} error={firstFieldError(error, "current_password")} />
      <PasswordField label={t("auth.reset.newPassword")} name="new_password" autoComplete="new-password" value={newPassword} onChange={setNewPassword} error={firstFieldError(error, "new_password")} minLength={10} />
      <PasswordField label={t("profile.confirmNew")} name="new_password_confirmation" autoComplete="new-password" value={confirmation} onChange={setConfirmation} error={firstFieldError(error, "new_password_confirmation")} minLength={10} />
      <PasswordMismatch password={newPassword} confirmation={confirmation} />
      <PasswordChecklist value={newPassword} />
      <AsyncButton pending={pending} disabled={!canSubmitPassword(newPassword, confirmation)} pendingLabel={t("auth.reset.updating")}>{t("profile.changePassword")}</AsyncButton>
    </form>
  );

  const names = splitName(user);

  const initials = [names.first, names.last].filter(Boolean).map((name) => name.charAt(0)).join("").toLocaleUpperCase(locale) || user.name.charAt(0).toLocaleUpperCase(locale);
  const roleKey = `role.${user.role}` as MessageKey;

  const content = (
    <>
      <ExpressPageTitle title={t("profile.title")} subtitle={t("profile.subtitle")} />
      <div className="mx-auto max-w-5xl space-y-6">
        <Panel>
          <header className="flex flex-col gap-5 border-t-4 border-[#145c40] p-5 sm:flex-row sm:items-center sm:p-8">
            <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-[#123d2d] text-2xl font-bold text-white">{initials}</span>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="break-words text-2xl font-semibold text-[#192f27]">{user.name}</p>
              <p className="break-all text-sm text-[#52645c]">{user.email}</p>
              <p className="text-sm font-medium text-[#192f27]">{t(roleKey)}</p>
            </div>
            <div className="shrink-0">
              <StatusPill status={user.email_verified ? "active" : "awaiting_payment"} icon={user.email_verified ? BadgeCheck : null} label={t(user.email_verified ? "profile.emailVerified" : "profile.emailUnverified")} />
            </div>
          </header>
        </Panel>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="min-w-0 space-y-6">
            <Panel>
              <section aria-labelledby="profile-personal-title" className="p-5 sm:p-6">
                <div className="mb-5 flex items-start gap-3">
                  <UserRound aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#145c40]" />
                  <div>
                    <h2 id="profile-personal-title" className="text-xl font-semibold text-[#192f27]">{t("profile.personal")}</h2>
                    <p className="mt-2 text-sm leading-6 text-[#52645c]">{t("profile.personalHelp")}</p>
                  </div>
                </div>
                <form onSubmit={handleProfile} className="space-y-5" aria-busy={profilePending}>
                  {profileError ? <FormAlert>{profileError.message}</FormAlert> : null}
                  {profileSaved ? <SuccessBanner message={t("profile.nameSaved")} /> : null}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    <AuthField label={t("auth.lastName")} name="last_name" autoComplete="family-name" maxLength={100} disabled={profilePending} error={firstFieldError(profileError, "last_name")} value={lastNameDraft ?? names.last} onChange={(value) => { setLastNameDraft(value); setProfileSaved(false); }} />
                    <AuthField label={t("auth.firstName")} name="first_name" autoComplete="given-name" maxLength={100} disabled={profilePending} error={firstFieldError(profileError, "first_name")} value={firstNameDraft ?? names.first} onChange={(value) => { setFirstNameDraft(value); setProfileSaved(false); }} />
                  </div>
                  <AsyncButton pending={profilePending} disabled={!(firstNameDraft ?? names.first).trim() || !(lastNameDraft ?? names.last).trim()} pendingLabel={t("profile.saving")}>{t("common.save")}</AsyncButton>
                </form>
              </section>
            </Panel>
            <Panel>
              <section aria-labelledby="profile-preferences-title" className="p-5 sm:p-6">
                <div className="mb-5 flex items-start gap-3">
                  <Languages aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#145c40]" />
                  <div>
                    <h2 id="profile-preferences-title" className="text-xl font-semibold text-[#192f27]">{t("profile.preferences")}</h2>
                    <p className="mt-2 text-sm leading-6 text-[#52645c]">{t("profile.languageHelp")}</p>
                  </div>
                </div>
                <label htmlFor="profile-language" className="mb-2 block text-sm font-semibold text-[#30483a]">{t("common.language")}</label>
                <select id="profile-language" className="h-12 w-full rounded-md border border-input bg-white px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a84b12]" value={locale} onChange={(event) => setLocale(event.target.value === "en" ? "en" : "fr")}>
                  <option value="fr">{t("profile.french")}</option>
                  <option value="en">{t("profile.english")}</option>
                </select>
              </section>
            </Panel>
          </div>
          <Panel>
            <section aria-labelledby="profile-security-title" className="p-5 sm:p-6">
              <div className="mb-5 flex items-start gap-3">
                <ShieldCheck aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#145c40]" />
                <div>
                  <h2 id="profile-security-title" className="text-xl font-semibold text-[#192f27]">{t("profile.security")}</h2>
                  <p className="mt-2 text-sm leading-6 text-[#52645c]">{t("profile.afterChange")}</p>
                </div>
              </div>
              {form}
            </section>
          </Panel>
        </div>
      </div>
    </>
  );

  if (user.role === "consular_admin") return <AdminShell>{content}</AdminShell>;
  if (user.role === "agent" || user.role === "supervisor") return <StaffShell>{content}</StaffShell>;
  return <ExpressShell>{content}</ExpressShell>;
}
