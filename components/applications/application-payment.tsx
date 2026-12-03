"use client";

import Script from "next/script";
import { useRef, useState } from "react";
import { AsyncButton } from "@/components/auth/auth-form";
import { useAuth } from "@/components/auth/auth-provider";

type Card = { mount: (node: HTMLElement) => void; destroy: () => void };
type Stripe = {
  elements: () => { create: (type: "card") => Card };
  confirmCardPayment: (
    secret: string,
    options: { payment_method: { card: Card } },
  ) => Promise<{ error?: { message?: string } }>;
};
declare global {
  interface Window {
    Stripe?: (key: string) => Stripe | null;
  }
}

type PaymentAttempt = {
  payment_key: string;
  client_secret?: string | null;
  payment_status: string;
  amount_minor: number;
  currency: string;
};

type Props = {
  applicationKey: string;
  /** Enregistre le brouillon avant de réserver le paiement. */
  beforePayment: () => Promise<void>;
  onPaid: () => void;
  /** Appelé quand l'usager annule la tentative : le dossier redevient un brouillon. */
  onCancelled: () => void;
  /** Reprise d'une tentative déjà réservée (dossier en attente de paiement). */
  resume?: boolean;
};

export function ApplicationPayment({
  applicationKey,
  beforePayment,
  onPaid,
  onCancelled,
  resume = false,
}: Props) {
  const { authenticatedRequest } = useAuth();
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("");
  const card = useRef<Card | null>(null);
  const stripe = useRef<Stripe | null>(null);
  const mount = useRef<HTMLDivElement | null>(null);
  const attempt = useRef<PaymentAttempt | null>(null);
  const publicKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const base = `/applications/${applicationKey}/payment`;

  /** Réserve (ou retrouve) la tentative de paiement ; le back renvoie la même tant qu'elle est en cours. */
  async function reserve(): Promise<PaymentAttempt> {
    const response = await authenticatedRequest<PaymentAttempt>(base, { body: {} });
    if (!response.data) throw new Error("Paiement indisponible");
    attempt.current = response.data;
    return response.data;
  }

  async function prepare() {
    setPending(true);
    setError("");
    try {
      await beforePayment();
      if (!publicKey || !window.Stripe) {
        throw new Error(
          "Le paiement par carte est momentanément indisponible. Votre brouillon est enregistré.",
        );
      }
      const reserved = await reserve();
      if (["paid", "waived"].includes(reserved.payment_status)) {
        onPaid();
        return;
      }
      setAmount(
        new Intl.NumberFormat("fr-FR", {
          style: "currency",
          currency: reserved.currency,
        }).format(reserved.amount_minor / 100),
      );
      stripe.current = window.Stripe(publicKey);
      if (!stripe.current || !mount.current) {
        throw new Error("Le formulaire de paiement ne peut pas être chargé.");
      }
      card.current?.destroy();
      card.current = stripe.current.elements().create("card");
      card.current.mount(mount.current);
      setReady(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Le paiement a échoué.");
    } finally {
      setPending(false);
    }
  }

  async function pay() {
    setPending(true);
    setError("");
    try {
      const current = attempt.current;
      if (!stripe.current || !card.current || !current?.client_secret) {
        throw new Error("Préparez le paiement avant de continuer.");
      }
      const result = await stripe.current.confirmCardPayment(current.client_secret, {
        payment_method: { card: card.current },
      });
      if (result.error) throw new Error(result.error.message ?? "Paiement refusé");
      const confirmed = await authenticatedRequest<{ payment_status: string }>(
        `${base}/${current.payment_key}/confirm`,
        { body: {} },
      );
      if (!["paid", "waived"].includes(confirmed.data?.payment_status ?? "")) {
        throw new Error("Confirmation en cours. Réessayez pour actualiser le paiement.");
      }
      onPaid();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Paiement non confirmé");
    } finally {
      setPending(false);
    }
  }

  async function cancel() {
    setPending(true);
    setError("");
    try {
      const current = attempt.current ?? (await reserve());
      await authenticatedRequest(`${base}/${current.payment_key}/cancel`, { body: {} });
      card.current?.destroy();
      card.current = null;
      attempt.current = null;
      setReady(false);
      onCancelled();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Annulation impossible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="ex-app space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-5">
      <Script src="https://js.stripe.com/v3/" strategy="afterInteractive" />
      <p className="text-base font-bold text-gray-800">Paiement sécurisé par carte {amount}</p>
      {error ? (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      ) : null}
      <div ref={mount} className={ready ? "rounded-xl border-2 border-gray-300 bg-white p-4" : ""} />
      <p className="text-xs text-muted-foreground">Paiement sécurisé par Stripe. Vos données bancaires ne transitent jamais par nos serveurs.</p>
      <AsyncButton type="button" pending={pending} onClick={() => void (ready ? pay() : prepare())}>
        {ready ? "Payer et confirmer" : resume ? "Reprendre le paiement" : "Préparer le paiement"}
      </AsyncButton>
      {ready || resume ? (
        <AsyncButton type="button" variant="secondary" pending={pending} onClick={() => void cancel()}>
          Annuler le paiement
        </AsyncButton>
      ) : null}
    </div>
  );
}
