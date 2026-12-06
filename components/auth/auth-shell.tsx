"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { consulate } from "@/lib/consulate";
import { LanguageSwitcher, useI18n } from "@/components/i18n/locale-provider";

export function AuthShell({ eyebrow, title, description, children, footer }: {
  eyebrow: string; title: string; description?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className="ex-app auth-layout">
      <a href="#auth-content" className="skip-link">{t("auth.shell.skip")}</a>
      <aside className="auth-aside">
        <Link href="/" className="auth-brand"><Image src="/images/logo-consulat-paris-reverse.png" alt={t("auth.shell.logoAlt")} width={240} height={76} priority /></Link>
        <div className="auth-aside-content"><p className="auth-aside-lead">{t("auth.shell.lead")}</p><address className="auth-aside-contact"><strong>{t("auth.shell.help")}</strong>{consulate.street}, {consulate.postalCode} {consulate.city}<br /><a href={consulate.phoneHref}>{consulate.phone}</a><br /><a href={`mailto:${consulate.email}`}>{consulate.email}</a></address></div>
        
      </aside>
      <div className="auth-main"><div className="flex flex-wrap items-center justify-between gap-3"><Link href="/" className="auth-back"><ArrowLeft size={16} aria-hidden="true" /> {t("auth.shell.home")}</Link><LanguageSwitcher /></div><main id="auth-content" tabIndex={-1} className="auth-form-container"><p className="design-eyebrow">{eyebrow}</p><h1>{title}</h1>{description?<p className="auth-description">{description}</p>:null}{children}{footer?<div className="auth-form-footer">{footer}</div>:null}</main><p className="auth-bottom">{t("auth.shell.logoAlt")}</p></div>
    </div>
  );
}
