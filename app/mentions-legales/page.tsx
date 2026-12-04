import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { consulate } from "@/lib/consulate";

export const metadata: Metadata = { title: "Mentions légales - e-Consulat Paris" };

export default function LegalNoticePage() {
  return (
    <main id="main" className="public-container py-12">
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#145c40] hover:underline"><ArrowLeft size={16} aria-hidden="true" />Retour à l’accueil</Link>
      <h1 className="mt-6 text-3xl font-semibold">Mentions légales</h1>
      <section className="mt-8 max-w-2xl space-y-3" aria-labelledby="editor">
        <h2 id="editor" className="text-xl font-semibold">Éditeur</h2>
        <p>{consulate.name}</p>
        <address className="not-italic leading-7">
          {consulate.street}, {consulate.postalCode} {consulate.city}, {consulate.country}<br />
          Téléphone : <a className="underline" href={consulate.phoneHref}>{consulate.phone}</a><br />
          E-mail : <a className="underline" href={`mailto:${consulate.email}`}>{consulate.email}</a>
        </address>
        <p className="text-sm text-[#52645c]">Ces coordonnées sont celles publiées sur le site officiel du Consulat général. Le directeur de la publication, l’hébergeur et la politique de confidentialité de ce portail restent à communiquer par le Consulat.</p>
      </section>
    </main>
  );
}
