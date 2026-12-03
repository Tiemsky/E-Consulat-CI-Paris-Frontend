"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { AsyncButton, FormAlert } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { setSessionStorageValue } from "@/lib/session-storage";

export default function CitizenSpacePage() {
  const router = useRouter();
  const { user, isCheckingSession, signOut, signOutEverywhere } = useAuth();
  const [pendingAction, setPendingAction] = useState<"current" | "all" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isCheckingSession && !user) router.replace("/connexion");
  }, [isCheckingSession, router, user]);

  async function handleSignOut(everywhere = false) {
    setPendingAction(everywhere ? "all" : "current");
    setError("");
    try {
      await (everywhere ? signOutEverywhere() : signOut());
      if (everywhere) setSessionStorageValue("econsulat.auth-notice", "Vous êtes déconnecté de vos appareils.");
      router.replace("/connexion");
    } catch {
      setError("La déconnexion a échoué. Réessayez.");
    } finally {
      setPendingAction(null);
    }
  }

  if (isCheckingSession || !user) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f8f2] px-4">
        <p role="status" className="inline-flex items-center gap-3 text-sm font-medium text-[#53675b]">
          <LoaderCircle className="size-5 animate-spin text-[#087a43]" aria-hidden="true" />
          Vérification de votre session…
        </p>
      </main>
    );
  }

  return (
    <AuthShell eyebrow="Votre espace personnel" title={`Bonjour ${user.name}`} description="Votre compte est prêt. Vous pourrez bientôt retrouver ici le suivi de vos démarches consulaires.">
      <div className="space-y-5">
        {error ? <FormAlert>{error}</FormAlert> : null}
        <div className="rounded-xl border border-[#e5e9df] bg-[#fafbf8] p-4">
          <p className="text-xs font-semibold uppercase tracking-[.12em] text-[#7b877d]">Adresse e-mail</p>
          <p className="mt-1 break-all text-sm font-medium text-[#30483a]">{user.email}</p>
          <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#357245]">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Adresse confirmée
          </p>
        </div>
        <Link href="/" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#dfe5dc] bg-white px-5 text-sm font-semibold text-[#31523e] transition hover:bg-[#f5f8f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16824a]">Retour aux démarches</Link>
        <Link href="/espace-usager/securite" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#087a43] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(8,122,67,.8)] transition hover:bg-[#06683a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16824a]">Modifier mon mot de passe</Link>
        <AsyncButton type="button" variant="secondary" pending={pendingAction === "current"} pendingLabel="Déconnexion…" disabled={pendingAction !== null} onClick={() => void handleSignOut()}>Se déconnecter</AsyncButton>
        <AsyncButton type="button" variant="secondary" pending={pendingAction === "all"} pendingLabel="Fermeture des sessions…" disabled={pendingAction !== null} onClick={() => void handleSignOut(true)}>Se déconnecter de tous mes appareils</AsyncButton>
      </div>
    </AuthShell>
  );
}
