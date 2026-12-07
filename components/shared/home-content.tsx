"use client";

import Image from "next/image";
import Link from "next/link";
import { consulate } from "@/lib/consulate";
import { ArrowRight, ArrowUpRight, ChevronRight, Menu } from "lucide-react";
import { iconForLabel } from "@/components/applications/service-icons";
import { LanguageSwitcher, useI18n } from "@/components/i18n/locale-provider";
import type { PublicFamily } from "@/lib/public-catalog";

export function HomeContent({ families }: { families: PublicFamily[] | null }) {
  const { t, locale } = useI18n();
  return (
    <div className="public-site">
      <a href="#contenu" className="skip-link">{t("home.skip")}</a>
      <div className="public-masthead"><div className="public-container">{t("home.republic")} <span>{t("home.motto")}</span></div></div>
      <header className="public-header">
        <div className="public-container public-nav">
          <Link href="/" aria-label={t("home.brandAria")} className="public-brand"><Image src="/images/logo-consulat-paris.png" alt={t("auth.shell.logoAlt")} width={190} height={60} priority /><span>e-Consulat<span>{t("home.brandTagline")}</span></span></Link>
          <nav aria-label={t("home.navMain")}><a href="#demarches">{t("home.navProcedures")}</a><a href="#parcours">{t("home.navPrepare")}</a></nav>
          <div className="public-nav-actions">
            <LanguageSwitcher />
            <Link href="/login" className="design-button">{t("home.myAccount")} <ArrowUpRight size={17} aria-hidden="true" /></Link>
            <details className="public-menu"><summary aria-label={t("home.menu")}><Menu size={22} aria-hidden="true" /></summary><nav aria-label={t("home.menuMobile")}><a href="#demarches">{t("home.navProcedures")}</a><a href="#parcours">{t("home.navPrepare")}</a><Link href="/login">{t("home.login")}</Link><Link href="/register">{t("home.createSpace")}</Link></nav></details>
          </div>
        </div>
      </header>
      <main id="contenu" tabIndex={-1}>
        <section className="public-hero">
          <div className="public-container public-hero-grid">
            <div><p className="design-eyebrow">{t("home.eyebrow")}</p><h2>{t("home.heroTitleA")}<em>{t("home.heroTitleB")}</em></h2><p className="public-lead">{t("home.lead")}</p><div className="public-actions"><Link href="/dashboard/services" className="design-button">{t("home.start")} <ArrowRight size={18} aria-hidden="true" /></Link><Link href="/login" className="design-text-link">{t("home.track")} <ChevronRight size={17} aria-hidden="true" /></Link></div><p className="public-note">{t("home.noAccount")} <Link href="/register">{t("home.createSpace")}</Link></p></div>
            <aside className="public-guide" aria-labelledby="guide-title"><div className="public-guide-head"><span className="design-eyebrow">{t("home.guideEyebrow")}</span><span className="public-guide-index" aria-hidden="true">01-03</span></div><h2 id="guide-title">{t("home.guideTitleA")}<br />{t("home.guideTitleB")}</h2><ol>{[
              [t("home.guide1.title"), t("home.guide1.text")],
              [t("home.guide2.title"), t("home.guide2.text")],
              [t("home.guide3.title"), t("home.guide3.text")],
            ].map(([title,description],i)=><li key={title}><span aria-hidden="true">0{i+1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol><a href="#parcours" className="design-text-link">{t("home.understand")} <ArrowRight size={17} aria-hidden="true" /></a></aside>
          </div>
        </section>
        <section id="demarches" className="public-services public-container" aria-labelledby="services-title"><div className="public-section-intro"><div><p className="design-eyebrow">{t("home.servicesEyebrow")}</p><h2 id="services-title">{t("home.servicesTitle")}</h2></div><p>{t("home.servicesIntro")}</p></div><div className="public-service-list">{families===null?<p className="public-note">{t("home.catalogDown")}</p>:families.length===0?<p className="public-note">{t("home.catalogEmpty")}</p>:families.map(({slug,name,nameEn,kind,count})=>{const Icon=iconForLabel(name);return <Link key={slug} href="/dashboard/services" className="public-service"><Icon className="public-service-icon" size={26} strokeWidth={1.5} aria-hidden="true" /><div><h3>{locale==="en"?nameEn:name}</h3><p>{t(kind==="operations"?"home.count.operations":"home.count.procedures",{count})}</p></div><ArrowUpRight size={22} aria-hidden="true" /></Link>})}</div></section>
        <section id="parcours" className="public-process"><div className="public-container public-process-grid"><div><p className="design-eyebrow">{t("home.processEyebrow")}</p><h2>{t("home.processTitleA")}<br />{t("home.processTitleB")}</h2><p>{t("home.processText")}</p><Link href="/register" className="design-button">{t("home.createSpace")} <ArrowRight size={18} aria-hidden="true" /></Link></div><dl><div><dt>{t("home.prepare")}</dt><dd>{t("home.prepareText")}</dd></div><div><dt>{t("home.submit")}</dt><dd>{t("home.submitText")}</dd></div><div><dt>{t("home.follow")}</dt><dd>{t("home.followText")}</dd></div></dl></div></section>
      </main>
      <footer className="public-footer"><div className="public-container"><div><strong>e-Consulat Paris</strong><p>{consulate.name}</p></div><address className="not-italic text-sm leading-6 text-[#52645c]">{consulate.street}<br />{consulate.postalCode} {consulate.city}, {consulate.country}<br /><a className="underline" href={consulate.phoneHref}>{consulate.phone}</a><br /><a className="underline" href={`mailto:${consulate.email}`}>{consulate.email}</a></address><nav aria-label={t("home.footerNav")}><Link href="/login">{t("home.login")}</Link><Link href="/register">{t("home.createSpace")}</Link><a href="#demarches">{t("home.navProcedures")}</a><Link href="/mentions-legales">{t("home.legal")}</Link></nav><p className="public-footer-note">{t("home.footerNote")}</p></div></footer>
    </div>
  );
}
