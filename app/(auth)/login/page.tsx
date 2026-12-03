"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton, AuthField, FormAlert, FormSuccess, PasswordField } from "@/components/auth/auth-form";
import { homeForRole } from "@/lib/roles";
import { AuthApiError, firstFieldError } from "@/lib/auth-api";
import { setSessionStorageValue, useSessionStorageValue } from "@/lib/session-storage";

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const notice = useSessionStorageValue("econsulat.auth-notice");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthApiError | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const signedInUser = await signIn(email.trim(), password, rememberMe);
      router.push(homeForRole(signedInUser.role));
    } catch (caught) {
      if (caught instanceof AuthApiError && caught.verificationRequired) {
        setSessionStorageValue("econsulat.pending-email", email.trim());
        router.push("/verify-email");
        return;
      }
      setError(caught instanceof AuthApiError ? caught : new AuthApiError("La connexion a échoué. Réessayez.", 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Espace usager"
      title="Connectez-vous à votre espace"
      description="Connectez-vous pour retrouver et suivre vos démarches consulaires."
      footer={<>Vous n’avez pas encore de compte ? <Link href="/register" className="font-semibold text-[#087a43] underline-offset-4 hover:underline">Créer mon espace</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate={false}>
        {error ? <FormAlert>{error.message}</FormAlert> : null}
        {notice ? <FormSuccess>{notice}</FormSuccess> : null}
        <AuthField label="Adresse e-mail" name="email" type="email" autoComplete="email" value={email} onChange={setEmail} error={firstFieldError(error, "email")} />
        <PasswordField label="Mot de passe" name="password" autoComplete="current-password" value={password} onChange={setPassword} error={firstFieldError(error, "password")} />
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-[#53675b]">
            <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="size-4 accent-[#087a43]" />
            Garder ma session ouverte
          </label>
          <Link href="/forgot-password" className="font-medium text-[#087a43] underline-offset-4 hover:underline">Mot de passe oublié ?</Link>
        </div>
        <AsyncButton pending={pending} pendingLabel="Connexion…">Se connecter</AsyncButton>
      </form>
    </AuthShell>
  );
}
