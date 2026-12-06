"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { consulate } from "@/lib/consulate";

export function LegalNotice() {
  const { t } = useI18n();
  return (
    <main id="main" className="public-container py-12">
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#145c40] hover:underline"><ArrowLeft size={16} aria-hidden="true" />{t("auth.shell.home")}</Link>
      <h1 className="mt-6 text-3xl font-semibold">{t("legal.title")}</h1>
      <section className="mt-8 max-w-2xl space-y-3" aria-labelledby="editor">
        <h2 id="editor" className="text-xl font-semibold">{t("legal.editor")}</h2>
        <p>{consulate.name}</p>
        <address className="not-italic leading-7">
          {consulate.street}, {consulate.postalCode} {consulate.city}, {consulate.country}<br />
          {t("legal.phone")} <a className="underline" href={consulate.phoneHref}>{consulate.phone}</a><br />
          {t("legal.email")} <a className="underline" href={`mailto:${consulate.email}`}>{consulate.email}</a>
        </address>
        <p className="text-sm text-[#52645c]">{t("legal.note")}</p>
      </section>
    </main>
  );
}
