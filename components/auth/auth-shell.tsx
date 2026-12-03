"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { consulate } from "@/lib/consulate";

export function AuthShell({ eyebrow, title, description, children, footer }: {
  eyebrow: string; title: string; description?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode;
}) {
  return (
    <div className="ex-app auth-layout">
      <a href="#auth-content" className="skip-link">Aller au formulaire</a>
      <aside className="auth-aside">
        <Link href="/" className="auth-brand"><Image src="/images/logo-consulat-paris-reverse.png" alt="Consulat général de Côte d’Ivoire à Paris" width={240} height={76} priority /></Link>
        <div className="auth-aside-content"><p className="auth-aside-lead">Préparez votre dossier, déposez-le et suivez son avancement depuis un seul espace.</p><address className="auth-aside-contact"><strong>Besoin d’aide ?</strong>{consulate.street}, {consulate.postalCode} {consulate.city}<br /><a href={consulate.phoneHref}>{consulate.phone}</a><br /><a href={`mailto:${consulate.email}`}>{consulate.email}</a></address></div>
        
      </aside>
      <div className="auth-main"><Link href="/" className="auth-back"><ArrowLeft size={16} aria-hidden="true" /> Retour à l’accueil</Link><main id="auth-content" tabIndex={-1} className="auth-form-container"><p className="design-eyebrow">{eyebrow}</p><h1>{title}</h1>{description?<p className="auth-description">{description}</p>:null}{children}{footer?<div className="auth-form-footer">{footer}</div>:null}</main><p className="auth-bottom">Consulat général de Côte d’Ivoire à Paris</p></div>
    </div>
  );
}
